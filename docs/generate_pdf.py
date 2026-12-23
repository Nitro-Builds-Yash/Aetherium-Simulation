import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    Preformatted,
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        
        # Header (Pages 2+)
        if self._pageNumber > 1:
            self.drawString(54, 750, "AETHERIUM PROTOCOL ($ATH) — Complete Project & Interview Manual")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(54, 742, 558, 742)
            
        # Footer
        self.setStrokeColor(colors.HexColor("#cbd5e1"))
        self.setLineWidth(0.5)
        self.line(54, 45, 558, 45)
        self.drawString(54, 32, "Confidential — Prepared for Technical Architecture & Full-Stack Interviews")
        self.drawRightString(558, 32, f"Page {self._pageNumber} of {page_count}")
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor("#0f172a"),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#0284c7"),
        spaceAfter=15
    )
    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=19,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=14,
        spaceAfter=8,
        keepWithNext=True
    )
    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#1e293b"),
        spaceBefore=10,
        spaceAfter=6,
        keepWithNext=True
    )
    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#334155"),
        spaceAfter=8
    )
    bullet_style = ParagraphStyle(
        'Bullet_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#334155"),
        leftIndent=15,
        spaceAfter=4
    )
    code_style = ParagraphStyle(
        'CodeBlock',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8,
        leading=10.5,
        textColor=colors.HexColor("#0f172a")
    )
    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#0369a1")
    )
    q_style = ParagraphStyle(
        'InterviewQ',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=8,
        spaceAfter=3,
        keepWithNext=True
    )
    a_style = ParagraphStyle(
        'InterviewA',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
        spaceAfter=8
    )

    story = []

    # Title block
    story.append(Paragraph("AETHERIUM PROTOCOL ($ATH)", title_style))
    story.append(Paragraph("Full-Stack Blockchain Simulation Platform: Architecture & Interview Guide", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#0284c7"), spaceAfter=15))

    def code_block(src):
        # Preformatted keeps indentation; keep lines under ~95 chars for 8pt Courier
        return Table([[Preformatted(src.strip("\n"), code_style)]], colWidths=[504], style=[
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ('LEFTPADDING', (0,0), (-1,-1), 8),
        ])

    def grid_table(rows, widths, header=True):
        t = Table([[Paragraph(c, body_style) for c in r] for r in rows], colWidths=widths)
        style = [
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
            ('TOPPADDING', (0,0), (-1,-1), 5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 5),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ]
        style.append(('BACKGROUND', (0,0), (-1,0), colors.HexColor("#f1f5f9")) if header
                     else ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#f1f5f9")))
        t.setStyle(TableStyle(style))
        return t

    # Executive Overview
    story.append(Paragraph("1. Executive Overview & Project DNA", h1_style))
    story.append(Paragraph(
        "<b>Aetherium ($ATH)</b> is a full-stack cryptocurrency simulation platform that models real blockchain mechanics "
        "end to end: <b>server-verified SHA-256 Proof-of-Work</b> mining computed in a browser Web Worker, a real-time "
        "WebSocket price oracle, <b>race-safe P2P transfers</b> with double-entry bookkeeping, a staking vault whose "
        "8.5% APY actually accrues and compounds, live push notifications, and an auditable transaction ledger. "
        "It ships with automated tests, GitHub Actions CI and a one-command Docker stack.",
        body_style
    ))
    story.append(Paragraph(
        "<b>Stack at a glance:</b><br/>"
        "• <b>Frontend:</b> React 18 SPA built with Vite, React Router 7, Context API, Chart.js, Web Workers + Web Crypto API, responsive design.<br/>"
        "• <b>Backend:</b> Node.js 22, Express, Socket.IO (JWT-authenticated rooms), Helmet, express-rate-limit.<br/>"
        "• <b>Database:</b> MongoDB with Mongoose 9: atomic conditional updates, aggregation pipelines, compound indexes.<br/>"
        "• <b>Security:</b> JWT auth on every wallet route, bcrypt hashing, signed single-use PoW challenges, input validation.<br/>"
        "• <b>Quality:</b> node:test unit + API integration tests (incl. a double-spend race test), CI, Docker Compose.",
        bullet_style
    ))
    story.append(Spacer(1, 8))
    story.append(grid_table([
        ["<b>Component</b>", "<b>Technology</b>", "<b>Responsibility</b>"],
        ["Client", "React 18, Vite, Axios, Chart.js", "Dashboard, mining terminal, trading, transfers, staking, ledger, leaderboard"],
        ["Mining worker", "Web Worker + crypto.subtle", "Searches nonces off the main thread so the UI never freezes"],
        ["Real-time", "Socket.IO", "Price ticks, public block feed, private per-user wallet notifications"],
        ["API", "Express, JWT, Helmet, rate limits", "Auth, wallet operations, recipient lookup, ledger and leaderboard queries"],
        ["Consensus", "Node crypto (SHA-256), JWT", "Issues signed challenges, re-hashes solutions, enforces difficulty and single use"],
        ["Persistence", "MongoDB, Mongoose 9", "Users, double-entry transactions, indexes, atomic balance updates"],
    ], [90, 150, 264]))
    story.append(Spacer(1, 12))

    # Section 2: Core System Modules
    story.append(Paragraph("2. Deep-Dive: Core System Modules & Architectural Flows", h1_style))

    story.append(Paragraph("A. Server-Verified Proof-of-Work (the key design decision)", h2_style))
    story.append(Paragraph(
        "A naive simulation lets the browser report \"I mined a block, pay me X\". That is trivially exploitable. "
        "Aetherium uses a challenge-response protocol instead: (1) the server issues a random 128-bit seed inside a short-lived, "
        "signed JWT bound to the user; (2) a Web Worker searches for a nonce where SHA-256(seed + nonce) begins with four hex zeros "
        "(~65,536 hashes on average); (3) the server re-computes the hash, checks the difficulty, rejects reused seeds and pays a "
        "fixed 5 ATH that is set on the server. The JWT makes challenges stateless, while a small in-memory set of used seeds blocks replays.",
        body_style
    ))
    story.append(code_block("""
// server/lib/pow.js - verify a submitted block
function verifySolution(userId, challenge, nonce) {
  let payload;
  try { payload = jwt.verify(challenge, JWT_SECRET); }          // signature + 5 min expiry
  catch { return { ok: false, error: 'Challenge invalid or expired' }; }
  if (payload.typ !== 'pow' || payload.uid !== String(userId))
    return { ok: false, error: 'Challenge does not belong to this wallet' };
  if (!Number.isSafeInteger(nonce) || nonce < 0)
    return { ok: false, error: 'Nonce must be a non-negative integer' };
  if (usedSeeds.has(payload.seed)) return { ok: false, error: 'Block already submitted' };

  const hash = sha256(payload.seed + nonce);
  if (!hash.startsWith('0'.repeat(payload.d)))
    return { ok: false, error: 'Hash does not meet the difficulty target' };
  usedSeeds.set(payload.seed, payload.exp * 1000);              // replay protection
  return { ok: true, hash };
}
"""))
    story.append(Spacer(1, 6))
    story.append(code_block("""
// client/src/workers/miner.worker.js - hashing off the main thread
self.onmessage = async ({ data: { seed, difficulty } }) => {
  const target = '0'.repeat(difficulty);
  for (let base = 0; ; base += 2000) {
    const hashes = await Promise.all(
      Array.from({ length: 2000 }, (_, i) => sha256Hex(seed + (base + i))));  // crypto.subtle
    const idx = hashes.findIndex((h) => h.startsWith(target));
    if (idx !== -1)
      return self.postMessage({ type: 'found', nonce: base + idx, hash: hashes[idx] });
    self.postMessage({ type: 'progress', nonce: base, hash: hashes[1999] }); // live HUD
  }
};
"""))
    story.append(PageBreak())

    story.append(Paragraph("B. Race-Safe P2P Transfers (preventing double-spend)", h2_style))
    story.append(Paragraph(
        "A read-check-write sequence (load user, check balance, save) lets two parallel requests both pass the check. "
        "Aetherium debits with a single <b>conditional atomic update</b>: the filter includes <code>balance &gt;= amount</code>, "
        "so MongoDB applies the <code>$inc</code> only if funds are still there at write time. An integration test fires 10 parallel "
        "15 ATH transfers from a 100 ATH wallet and asserts exactly 6 succeed and the final balance is 10. If the credit fails, the debit is refunded "
        "(a compensating action). Two transaction records share one hash (double entry), and the recipient gets a live Socket.IO notification.",
        body_style
    ))
    story.append(code_block("""
// server/routes/walletRoutes.js - POST /api/wallet/transfer  (req.userId comes from the JWT)
const sender = await User.findOneAndUpdate(
  { _id: req.userId, balance: { $gte: transferAmount } },   // check + debit in ONE operation
  { $inc: { balance: -transferAmount } },
  { returnDocument: 'after' }
);
if (!sender) return res.status(400).json({ message: 'Insufficient funds for transfer' });

const credited = await User.findByIdAndUpdate(recipient._id,
  { $inc: { balance: transferAmount } });
if (!credited) {                                             // compensating refund
  await User.findByIdAndUpdate(sender._id, { $inc: { balance: transferAmount } });
  return res.status(409).json({ message: 'Recipient no longer exists; transfer reverted' });
}
await Transaction.insertMany([
  { userId: sender._id, type: 'transfer_send', amount: transferAmount,
    counterparty: recipient.username, txHash },
  { userId: recipient._id, type: 'transfer_receive', amount: transferAmount,
    counterparty: sender.username, txHash }
]);
io.to(`user:${recipient._id}`)
  .emit('wallet:received', { from: sender.username, amount: transferAmount });
"""))
    story.append(Spacer(1, 8))

    story.append(Paragraph("C. Staking Vault with Real Yield (8.5% APY)", h2_style))
    story.append(Paragraph(
        "Pending yield is computed from time elapsed since the position was last touched: "
        "<code>staked x 0.085 x (elapsed / 1 year)</code>. Every stake or unstake rolls that yield into the principal (so it compounds) "
        "and records a <code>yield</code> transaction. Updates use <b>optimistic concurrency</b>: the filter includes the previously read "
        "<code>stakedAmount</code> and <code>lastStakedAt</code>, so a concurrent change makes the update miss (HTTP 409) instead of silently "
        "losing money. The UI shows the accruing yield ticking up every second.",
        body_style
    ))
    story.append(Spacer(1, 6))

    story.append(Paragraph("D. Real-Time Layer: Oracle, Block Feed and Private Notifications", h2_style))
    story.append(Paragraph(
        "One Socket.IO server carries three streams. (1) <b>Market oracle:</b> a multiplicative random walk (about 0.35% per 8 s tick) keeps "
        "one hour of history. New clients get a snapshot, and after that the server broadcasts only the new point (a delta), not the whole series. "
        "(2) <b>Public block feed:</b> every confirmed block is broadcast to all clients. "
        "(3) <b>Private wallet events:</b> the socket handshake carries the JWT. If it is valid, the socket joins room <code>user:&lt;id&gt;</code>, "
        "so the server can push 'you received X ATH' to only that user's open tabs. Purchases are priced from the same oracle on the server, "
        "so the client cannot choose its own exchange rate.",
        body_style
    ))
    story.append(Spacer(1, 8))

    # Section 3: Data Schemas & Models
    story.append(Paragraph("3. Database Modeling & Integrity (Mongoose 9)", h1_style))
    story.append(code_block("""
// models/User.js
const userSchema = new mongoose.Schema({
  username:      { type: String, required: true, unique: true, trim: true },
  password:      { type: String, required: true },           // bcrypt hash
  walletAddress: { type: String, unique: true },             // 0x + 40 hex chars
  balance:       { type: Number, default: 100 },             // 100 ATH welcome bonus
  stakedAmount:  { type: Number, default: 0 },
  lastStakedAt:  { type: Date },
  createdAt:     { type: Date, default: Date.now }
});
// Mongoose 9: pre hooks are promise-based (no next() callback)
userSchema.pre('save', function assignWalletAddress() {
  if (!this.walletAddress) this.walletAddress = '0x' + crypto.randomBytes(20).toString('hex');
});

// models/Transaction.js
const transactionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true,
          enum: ['mine', 'buy', 'transfer_send', 'transfer_receive',
                 'stake', 'unstake', 'yield'] },
  amount: { type: Number, required: true },
  counterparty: String, txHash: { type: String, required: true },
  blockHeight: { type: Number, default: 1 }, date: { type: Date, default: Date.now }
});
transactionSchema.index({ userId: 1, date: -1 });   // serves "my latest 50 transactions"
"""))
    story.append(Spacer(1, 6))
    story.append(Paragraph(
        "The leaderboard uses an aggregation pipeline (<code>$addFields</code> total = balance + staked, <code>$sort</code>, "
        "<code>$limit</code>). The caller's own rank is one <code>countDocuments</code> with <code>$expr</code> counting users with larger holdings.",
        body_style
    ))

    story.append(PageBreak())

    # Section 4: Interview Q&A Section
    story.append(Paragraph("4. Technical Interview Masterclass: Questions & Answers", h1_style))

    qa_list = [
        (
            "Q1: Give me a 60-second pitch of Aetherium.",
            "A: It's a full-stack crypto simulation on React, Node/Express, MongoDB and Socket.IO. Users mine real SHA-256 proof-of-work in a "
            "Web Worker, and the server re-verifies every block before paying out. Users can also buy tokens at a live oracle price, send them peer-to-peer "
            "with double-spend protection, and stake them for an 8.5% APY that actually accrues. Transfers trigger live notifications to the recipient. "
            "It has unit and integration tests running in GitHub Actions and starts locally with one docker compose command."
        ),
        (
            "Q2: How do you stop users from cheating the mining rewards?",
            "A: The client never decides anything. The server issues a random seed signed into a JWT that is bound to the user and expires in 5 minutes. The client "
            "returns only a nonce. The server re-hashes seed + nonce, checks the leading zeros, makes sure the seed hasn't been used before, and pays a "
            "fixed 5 ATH. A request with a fake hash, another user's challenge, a replayed challenge or a made-up 'amount' earns nothing. Each case has a test."
        ),
        (
            "Q3: How do you prevent double-spending?",
            "A: The balance check and the debit happen in one atomic MongoDB operation: findOneAndUpdate with the filter "
            "{ _id, balance: { $gte: amount } } and a $inc. If two requests race, only the ones that still find enough balance match. "
            "I test it by firing 10 parallel transfers of 15 ATH from 100 ATH and asserting exactly 6 succeed. Debit and credit are two writes, "
            "so if the credit fails I refund the sender. In production I'd wrap both in a multi-document transaction (session.withTransaction), "
            "which requires a replica set."
        ),
        (
            "Q4: Why a Web Worker for mining?",
            "A: Hashing tens of thousands of candidates is CPU-heavy. On the main thread it competes with rendering and input. "
            "The worker runs the search with crypto.subtle in batches of 2,000 and posts throttled progress messages (about every 150 ms) back to React. "
            "'Stop' simply terminates the worker, so the UI stays at 60 fps while mining."
        ),
        (
            "Q5: How does the real-time layer work, and how is it secured?",
            "A: Socket.IO pushes price ticks to everyone. The server sends a snapshot on connect and only new points after that, which cuts bandwidth. "
            "The handshake carries the JWT. If it's valid, the socket joins a private room per user, so wallet events like incoming transfers go only "
            "to the owner. Invalid tokens still connect anonymously for public data. With multiple servers I'd add the Redis adapter so rooms work across nodes."
        ),
        (
            "Q6: What did you do for API security?",
            "A: Every wallet route takes the user from the verified JWT, never from the request body. That was a real bug I found and fixed: the "
            "original version trusted a userId sent by the client. Other measures: Helmet headers; rate limits (20 auth attempts per 15 minutes); "
            "type-checking inputs to block NoSQL operator injection ({\"$gt\": \"\"}); the same error for an unknown user or a wrong password, so usernames "
            "can't be discovered; no hard-coded JWT secret; a body size limit; and JSON errors instead of stack traces."
        ),
        (
            "Q7: How is it tested?",
            "A: The tests use node:test, with no extra framework. Unit tests cover the PoW verifier (valid, replay, wrong user, forged or expired token), the yield "
            "math and the oracle's limits. API integration tests use supertest against a real MongoDB: auth, mining, transfers including the race, "
            "buying, staking with yield, the leaderboard, and a socket client checking the live notification. GitHub Actions runs them against a "
            "MongoDB service container, runs npm audit, builds the React app with warnings treated as errors, and builds the Docker images."
        ),
        (
            "Q8: How would you scale it to 100,000 users?",
            "A: Run several stateless API instances behind a load balancer, and add the Socket.IO Redis adapter. Move the used-seed set and the rate-limit "
            "counters into Redis so they are shared. Use a MongoDB replica set for transactions and read scaling, and shard by userId if writes outgrow one "
            "primary. Raise the mining difficulty as the number of miners grows. Cache the leaderboard (for example, recompute it every few seconds) instead of "
            "aggregating on every request."
        ),
    ]
    for q, a in qa_list:
        story.append(Paragraph(q, q_style))
        story.append(Paragraph(a, a_style))

    story.append(PageBreak())

    # Section 5: Runbook
    story.append(Paragraph("5. Runbook: Run, Test and Demo", h1_style))
    story.append(code_block("""
# Option A - everything in Docker (MongoDB + API + web app)
docker compose up --build            # app: http://localhost:3000   api: http://localhost:5000

# Option B - run the pieces yourself (needs MongoDB on 27017)
cd server && cp .env.example .env && npm install && npm start
cd client && npm install && npm start

# Tests
cd server && npm test                                     # unit tests
MONGO_TEST_URI=mongodb://127.0.0.1:27017/aetherium_test npm test   # + API integration tests
"""))
    story.append(Spacer(1, 8))
    story.append(Paragraph(
        "<b>Live demo script (3 minutes):</b> sign up two users in two browser windows. Mine a block and point out the hash's leading zeros and the "
        "server verification. Send ATH from one user to the other and show the instant toast in the second window. Stake some ATH and show the yield "
        "counter ticking. Open the leaderboard and the CSV ledger export. Finish with the green CI checks on GitHub.",
        body_style
    ))
    story.append(Spacer(1, 12))

    # Section 6: Resume bullets
    story.append(Paragraph("6. Resume Highlights / Talking Points", h1_style))
    story.append(grid_table([
        ["<b>Security & consensus</b>",
         "Designed a server-verified SHA-256 proof-of-work protocol (signed single-use challenges, replay protection), closing a flaw where clients could mint arbitrary rewards."],
        ["<b>Data integrity</b>",
         "Prevented double-spending with atomic conditional MongoDB updates and optimistic concurrency; validated with a parallel-request integration test."],
        ["<b>Real-time & performance</b>",
         "Built Socket.IO streams with JWT-authenticated private rooms for live transfer notifications, and moved hashing into a Web Worker to keep the UI responsive."],
        ["<b>Engineering quality</b>",
         "Added unit and integration tests, GitHub Actions CI (MongoDB service, audit, build, Docker) and a one-command Docker Compose stack; upgraded to Mongoose 9 with zero known vulnerabilities."],
    ], [130, 374], header=False))
    story.append(Spacer(1, 25))

    story.append(Paragraph("— End of Manual — Forged for Aetherium Protocol ($ATH) —", ParagraphStyle(
        'FooterNote',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8.5,
        alignment=1,
        textColor=colors.HexColor("#64748b")
    )))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully built at: {filename}")

if __name__ == '__main__':
    # Writes next to this script, so it works on any machine
    target_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "AETHERIUM_PROJECT_AND_INTERVIEW_MANUAL.pdf")
    build_pdf(target_path)
