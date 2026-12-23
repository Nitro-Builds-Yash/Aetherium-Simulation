// Atomic, drift-free balance arithmetic.
//
// MongoDB stores numbers as IEEE-754 doubles, so a plain $inc accumulates float error
// (0.7 + 0.1 is stored as 0.7999999999999999). The UI shows "0.8", the user tries to
// move 0.8, and a strict comparison rejects it. Every balance change therefore goes
// through an update pipeline that adds AND rounds to 8 decimals in a single atomic step.
const mongoose = require('mongoose');

// Comparisons allow for drift already present in older documents.
const EPSILON = 1e-9;

const PIPELINE = { updatePipeline: true }; // Mongoose 9 requires an explicit opt-in

const roundedAdd = (field, delta) => ({ $round: [{ $add: [{ $ifNull: [`$${field}`, 0] }, delta] }, 8] });

// Pipeline stage that adds `delta` to each listed field and rounds the result.
function addTo(deltas, extraSet = {}) {
  const set = { ...extraSet };
  for (const [field, delta] of Object.entries(deltas)) set[field] = roundedAdd(field, delta);
  return [{ $set: set }];
}

// Credit (or debit, with a negative amount) a user unconditionally. Returns the updated doc.
function credit(User, userId, amount) {
  return User.findOneAndUpdate({ _id: userId }, addTo({ balance: amount }), {
    ...PIPELINE,
    returnDocument: 'after'
  });
}

// Debit only if the balance still covers it (check + write in one operation, so two
// concurrent requests can never both spend the same funds). Returns null if insufficient.
function debitIfFunded(User, userId, amount) {
  return User.findOneAndUpdate(
    { _id: userId, balance: { $gte: amount - EPSILON } },
    addTo({ balance: -amount }),
    { ...PIPELINE, returnDocument: 'after' }
  );
}

// Monotonic sequence numbers (e.g. block height) that stay unique under concurrency.
const Counter =
  mongoose.models.Counter ||
  mongoose.model('Counter', new mongoose.Schema({ _id: String, seq: Number }, { versionKey: false }));

async function nextSequence(name, seedIfMissing) {
  const bump = () => Counter.findOneAndUpdate({ _id: name }, { $inc: { seq: 1 } }, { returnDocument: 'after' });
  let doc = await bump();
  if (!doc) {
    // First use: start after whatever already exists (e.g. blocks mined before counters existed)
    const start = seedIfMissing ? await seedIfMissing() : 0;
    try {
      await Counter.create({ _id: name, seq: start });
    } catch (err) {
      if (err.code !== 11000) throw err; // another request created it first - fine
    }
    doc = await bump();
  }
  return doc.seq;
}

module.exports = { EPSILON, PIPELINE, addTo, credit, debitIfFunded, nextSequence };
