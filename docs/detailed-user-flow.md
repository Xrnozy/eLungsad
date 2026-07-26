# eLunsad — Detailed User Flow (UI Steps & Gates)

Step-by-step guide to **what each actor must enter, click, and satisfy** before proceeding. Reflects **implemented** UI only (`mobile/js/*`, `*-portal/js/*`, shared validation logic).

**Related:** [system-flow.md](system-flow.md) (status machine & actors) · [demo-walkthrough.md](demo-walkthrough.md) · [credentials.md](../supabase/credentials.md)

**Password (all demo accounts):** `Demo@eLunsad2026`

---

## How to read each step

| Field | Meaning |
|-------|---------|
| **Where** | Portal, module, wizard step |
| **Required** | Fields the user must fill (or optional) |
| **Button** | Exact label from UI |
| **Before next** | What must be true to enable the button or advance |
| **Gate / blocker** | Hard validation or status check |
| **Result** | Status or queue change |

**Legend (flowcharts below):** `[Screen / step]` · `{Decision gate}` · `([Button / action])` · edge labels = status or condition

---

## Detailed flowcharts

### Master — end-to-end (all actors)

```mermaid
flowchart TD
    subgraph MobileStudent["Mobile — Student"]
        ST_LOGIN["Sign in<br/>email + password"]
        ST_HOME["Research tab"]
        ST_WIZ["6-step wizard + submitter verify"]
        ST_CAP["co_author_pending"]
        ST_SR["school_review"]
        ST_RESUB["Continue draft + re-submit"]
        ST_IND["Start Independent Review"]
        ST_OPP["Opportunities tab"]
    end

    subgraph MobileCoAuth["Mobile — Co-author"]
        CA_NOTIF["Notifications: invite card"]
        CA_DEC{"Decline or confirm?"}
        CA_DECL["co_authors: declined"]
        CA_VERIFY["coauthor-verify 4 steps"]
        CA_CONF["co_authors: confirmed"]
    end

    subgraph SchoolPortal["School portal"]
        ADV_Q["Adviser: Verification queue"]
        ADV_ACT{"Adviser action?"}
        ADV_AFF["compliance_review"]
        ADV_RET["returned_for_correction"]
        RO_END["Research office: Endorsement"]
        ESC_Q["Escalation queue day 10+"]
        RO_ACT{"Research office action?"}
        ST_DS["dost_screening"]
        ST_IT["independent_track"]
        ST_WD["withdrawn"]
    end

    subgraph DOSTPortal["DOST portal"]
        DOS_SCR["Screening queue"]
        DOS_PASS["dost_review"]
        DOS_REV["revision_requested"]
        DOS_EVAL["Evaluation scorecard"]
        DOS_EL["eligible"]
        DOS_SL["shortlisted"]
        DOS_MAT["matched"]
        DOS_COMM["Commercialization"]
    end

    subgraph GovPortal["Government portal"]
        GN_NEED["Needs intake / convert report"]
        GN_OPEN["need: open"]
        GN_INT["Express interest"]
        GN_PILOT["Pilot dashboard"]
        GN_AD["adopted / need fulfilled"]
    end

    subgraph CitizenPortal["Citizen report portal"]
        CIT_SUB["Report a problem"]
        CIT_TRK["Track status"]
        CIT_GOV["Gov: Citizen reports"]
    end

    subgraph CompanyPortal["Private company portal"]
        CO_DISC["Discovery"]
        CO_ACC["Access: NDA request"]
        CO_INT["Interest: Submit EOI"]
        CO_AGR["Agreements"]
    end

    ST_LOGIN --> ST_HOME
    ST_HOME --> ST_WIZ
    ST_WIZ -->|pending co-authors| ST_CAP
    ST_WIZ -->|no pending co-authors| ST_SR
    ST_CAP --> CA_NOTIF
    CA_NOTIF --> CA_DEC
    CA_DEC -->|Decline| CA_DECL
    CA_DEC -->|Review and confirm| CA_VERIFY
    CA_VERIFY --> CA_CONF
    CA_CONF --> ST_RESUB
    CA_DECL --> ST_RESUB
    ST_RESUB --> ST_SR
    ST_SR --> ADV_Q
    ADV_Q --> ADV_ACT
    ADV_ACT -->|Affirm submission| ADV_AFF
    ADV_ACT -->|Return for correction| ADV_RET
    ADV_RET --> ST_RESUB
    ADV_AFF --> RO_END
    RO_END -->|Endorse to DOST| ST_DS
    ST_SR -->|day 10+ no adviser action| ESC_Q
    ESC_Q --> RO_ACT
    RO_ACT -->|Confirm submission| ADV_AFF
    RO_ACT -->|Assign another reviewer| ST_SR
    RO_ACT -->|Request corrections| ADV_RET
    RO_ACT -->|Record rejection| ST_WD
    RO_ACT -->|Allow independent track| ST_IT
    ST_SR -->|independent_eligible + 7 days| ST_IND
    ST_IND --> ST_IT
    ST_DS --> DOS_SCR
    ST_IT --> DOS_SCR
    DOS_SCR -->|Pass screening| DOS_PASS
    DOS_SCR -->|Return for revision| DOS_REV
    DOS_REV --> ST_RESUB
    DOS_PASS --> DOS_EVAL
    DOS_EVAL -->|Mark eligible| DOS_EL
    DOS_EVAL -->|Request revision| DOS_REV
    DOS_EL --> DOS_SL
    DOS_EL --> DOS_MAT
    DOS_EL --> DOS_COMM
    GN_NEED --> GN_OPEN
    GN_OPEN --> DOS_MAT
    CIT_SUB --> CIT_TRK
    CIT_SUB --> CIT_GOV
    CIT_GOV --> GN_OPEN
    DOS_MAT --> GN_INT
    DOS_MAT --> ST_OPP
    GN_INT --> GN_PILOT
    GN_PILOT --> GN_AD
    CO_DISC --> CO_ACC
    CO_DISC --> CO_INT
    CO_ACC --> DOS_COMM
    CO_INT --> CO_AGR
    DOS_COMM --> CO_AGR
    ST_OPP -->|Accept match| GN_INT
    ST_OPP -->|Verify my rights| DOS_COMM

    classDef gate fill:#fff3cd,stroke:#b8860b
    classDef status fill:#e7f3ff,stroke:#4a90d9
    class ST_CAP,ST_SR,ST_DS,ST_IT,ST_WD,DOS_REV,DOS_EL,DOS_SL,DOS_MAT,GN_AD status
    class CA_DEC,ADV_ACT,RO_ACT gate
```

### Student — submission wizard (6 steps)

```mermaid
flowchart TD
    subgraph Entry["Research tab /mobile/"]
        E0{"Editable submission exists?"}
        E0 -->|No| BTN_NEW(["Submit research"])
        E0 -->|draft / co_author_pending / returned| BTN_CONT(["Continue draft"])
        BTN_NEW --> S1
        BTN_CONT --> S1
    end

    subgraph Step1["Step 1 of 6 — Details"]
        S1["Research title required maxlength 200<br/>Field of study optional<br/>Abstract optional"]
        G1{"Title trimmed non-empty?"}
        S1 --> G1
        G1 -->|No: toast Enter a research title| S1
        G1 -->|Yes: createDraft + updateSubmission| BTN_C1(["Continue"])
    end

    subgraph Step2["Step 2 of 6 — Files"]
        S2["Research paper PDF optional to advance<br/>Prototype or demo URL optional"]
        G2{"File selected?"}
        S2 --> G2
        G2 -->|Yes| G2PDF{"PDF MIME only?"}
        G2PDF -->|No: reject| S2
        G2PDF -->|Yes: SHA-256 hash| BTN_C2(["Continue"])
        G2 -->|No file| BTN_C2
    end

    subgraph Step3["Step 3 of 6 — Authors"]
        S3["Co-author name + Co-author email<br/>0+ co-authors allowed"]
        G3{"submissionId exists?"}
        S3 --> G3
        G3 -->|No| TOAST3["Toast: Save details first"]
        G3 -->|Yes| BTN_ADD(["Add co-author"])
        BTN_ADD --> S3
        BTN_C3(["Continue"]) --> S4
    end

    subgraph Step4["Step 4 of 6 — Visibility"]
        S4["Radio: Public summary / Protected access<br/>Confidential review default / Full public"]
        BTN_C4(["Continue"]) --> S5
    end

    subgraph Step5["Step 5 of 6 — Review"]
        S5["Read-only: paper version, co-authors, visibility"]
        BTN_C5(["Continue"]) --> S6
    end

    subgraph Step6["Step 6 of 6 — Submit"]
        S6["Terms and conditions body"]
        G6A{"Scrolled T&C to bottom<br/>or content fits?"}
        G6B{"Checkbox: I have read and agree<br/>to the terms and conditions?"}
        S6 --> G6A
        G6A -->|No: hint Scroll to read| S6
        G6A -->|Yes: checkbox enabled| G6B
        G6B -->|No| S6
        G6B -->|Yes| BTN_SUB
    end

    BTN_C1 --> S2
    BTN_C2 --> S3
    BTN_C3 --> S4
    BTN_C4 --> S5
    BTN_C5 --> S6

    subgraph VerifyGate["Gate at final submit"]
        GFIN{"Title + PDF on file?"}
        VERIFY["Opens submitter-verify overlay"]
        BTN_SUB(["Submit for verification"]) --> GFIN
        GFIN -->|No PDF| BLOCK["Blocked at verify step 4"]
        GFIN -->|OK| VERIFY
    end

    classDef gate fill:#fff3cd,stroke:#b8860b
    classDef btn fill:#e8f5e9,stroke:#2e7d32
    class G1,G2,G2PDF,G3,G6A,G6B,GFIN,E0 gate
    class BTN_NEW,BTN_CONT,BTN_C1,BTN_C2,BTN_C3,BTN_C4,BTN_C5,BTN_SUB,BTN_ADD btn
```

### Student — submitter eGov verify (4 steps)

```mermaid
flowchart TD
    subgraph V1["Verify 1 of 4 — Submission review"]
        P1["Read-only: title, authors, visibility"]
        BTN_V1B(["Back — closes wizard"])
        BTN_V1N(["Continue to attestation"])
        P1 --> BTN_V1N
    end

    subgraph V2["Verify 2 of 4 — Submitter attestation"]
        P2["Consent text scroll area"]
        G2A{"Scrolled consent to bottom?"}
        G2B{"Checkbox: I attest that this submission<br/>is accurate and agree to verification?"}
        P2 --> G2A
        G2A -->|No| P2
        G2A -->|Yes| G2B
        G2B -->|No| P2
        G2B -->|Yes| BTN_V2(["I attest — continue"])
        BTN_V2B(["Back"])
    end

    subgraph V3["Verify 3 of 4 — Identity"]
        P3["Simulated eGovPH face match"]
        BTN_V3F(["Verify identity"])
        BTN_V3C(["Continue"])
        P3 --> BTN_V3F
        BTN_V3F -->|Verifying about 1.8s| BTN_V3C
    end

    subgraph V4["Verify 4 of 4 — Electronic signature"]
        P4["Signature summary read-only"]
        G4A{"Title non-empty?"}
        G4B{"paper_file_path or document_hash?"}
        BTN_V4(["Submit for verification"])
        P4 --> G4A
        G4A -->|No| BLOCK4["Toast error"]
        G4A --> G4B
        G4B -->|No PDF| BLOCK4
        G4B -->|Yes| BTN_V4
        BTN_V4 -->|Submitting| OUT{"Pending co-authors?"}
        OUT -->|Yes| CAP["co_author_pending"]
        OUT -->|No| SR["school_review + school_verification queue<br/>10-day adviser deadline"]
    end

    BTN_V1N --> V2
    BTN_V2 --> V3
    BTN_V3C --> V4

    classDef gate fill:#fff3cd,stroke:#b8860b
    class G2A,G2B,G4A,G4B,OUT gate
```

### Co-author — invite to confirmation

```mermaid
flowchart TD
    subgraph Notify["Notifications tab"]
        CARD["Invite card: research preview"]
        BTN_REV(["Review and confirm"])
        BTN_DEC(["Decline"])
        CARD --> BTN_REV
        CARD --> BTN_DEC
    end

    BTN_DEC --> DECL["co_authors.status = declined<br/>No verify flow"]

    BTN_REV --> C1

    subgraph C1["Verify 1 of 4 — Research preview"]
        P1["Read-only project detail"]
        ERR{"Load error?"}
        P1 --> ERR
        ERR -->|Yes| BTN_CA(["Cancel"]) 
        ERR -->|Yes| BTN_CAY(["Continue anyway"])
        ERR -->|No| BTN_CC(["Continue to consent"])
    end

    subgraph C2["Verify 2 of 4 — Co-author participation"]
        P2["Consent scroll area"]
        G2A{"Scrolled consent to bottom?"}
        G2B{"Checkbox: I consent to participate<br/>as a co-author and agree?"}
        P2 --> G2A
        G2A -->|No| P2
        G2A -->|Yes| G2B
        G2B -->|No| P2
        G2B -->|Yes| BTN_AG(["I agree — continue"])
        BTN_DCL(["Decline"])
    end

    subgraph C3["Verify 3 of 4 — Identity"]
        BTN_ID(["Verify identity"])
        BTN_IDC(["Continue"])
        BTN_ID --> BTN_IDC
    end

    subgraph C4["Verify 4 of 4 — Electronic signature"]
        BTN_FIN(["Complete confirmation"])
        BTN_FIN -->|Confirming| CONF["co_authors.status = confirmed<br/>eGov metadata stored"]
    end

    BTN_CC --> C2
    BTN_CAY --> C2
    BTN_AG --> C3
    BTN_IDC --> C4

    CONF --> NOTE["Primary submitter must re-submit<br/>auto-advance NOT implemented"]

    classDef gate fill:#fff3cd,stroke:#b8860b
    class ERR,G2A,G2B gate
```

### School — verification, deadlines, escalation, endorse

```mermaid
flowchart TD
    SR["school_review"] --> ADV

    subgraph Adviser["Adviser — Verification module"]
        ADV["Select row in Verification queue"]
        DET["Detail panel read-only<br/>deadline chip, co-author warning"]
        ADV --> DET
        DET --> ACT{"Adviser action?"}
        ACT -->|Affirm submission| AFF["compliance_review<br/>school_compliance queue"]
        ACT -->|Return for correction| MOD["Modal: Correction notes textarea"]
        GRET{"Notes trimmed >= 10 chars?"}
        MOD --> GRET
        GRET -->|No| MOD
        GRET -->|Yes| BTN_SEND(["Send to student"])
        BTN_SEND --> RFC["returned_for_correction<br/>student notified mobile"]
        BTN_CAN(["Cancel"])
    end

  RFC --> MOB["Student: Continue draft on mobile"]

    subgraph Deadline["Simulated deadline engine"]
        SR --> D10{"Day 10+ elapsed<br/>no adviser action?"}
        D10 -->|Yes| ESC["Escalation queue<br/>research office role only"]
        D10 -->|No| REM["Reminders days 5, 8, 10"]
    end

    subgraph Escalation["Research office — Escalation module"]
        ESC --> SEL["Select escalated row"]
        SEL --> RO{"Research office action?"}
        RO -->|Confirm submission| AFF
        RO -->|Assign another reviewer| REASSIGN["New 10-day deadline<br/>same adviser reassigned"]
        REASSIGN --> SR
        RO -->|Request corrections| MOD2["Modal notes >= 10 chars"]
        MOD2 --> RFC
        RO -->|Record rejection| MOD3["Modal reason >= 10 chars"]
        MOD3 --> WD["withdrawn"]
        RO -->|Allow independent track| IT["independent_track"]
    end

    AFF --> END

    subgraph Endorse["Research office — Endorsement module"]
        END["Select row Ready for DOST"]
        GEND{"Status compliance_review?"}
        END --> GEND
        GEND -->|Yes| BTN_END(["Endorse to DOST"])
        BTN_END --> DS["dost_screening<br/>dost_screening queue"]
    end

    SR --> INDELIG{"escalation_level<br/>independent_eligible?"}
    INDELIG -->|Yes after 7 days escalated| MOB_IND["Student: Start Independent Review"]
    MOB_IND --> IT

    classDef gate fill:#fff3cd,stroke:#b8860b
    class ACT,GRET,D10,RO,GEND,INDELIG gate
```

### DOST — screening, evaluation, matching, shortlist, commercialization

```mermaid
flowchart TD
    DS["dost_screening"] --> SCR

    subgraph Screening["Screening module — Awaiting screening"]
        SCR["Select submission row"]
        SCR --> SACT{"Screening action?"}
        SACT -->|Pass screening| DR["dost_review<br/>dost_evaluation queue"]
        SACT -->|Return for revision| SMOD["Modal: Revision notes >= 10 chars"]
        SMOD --> BTN_SS(["Send to student"])
        BTN_SS --> RR["revision_requested"]
    end

    DR --> EVAL

    subgraph Evaluation["Evaluation module — Technical review"]
        EVAL["Select submission row"]
        SC["Scorecard inputs 1-5 step 0.1 each:<br/>Feasibility, Originality, Usefulness,<br/>Readiness, Scalability"]
        GSC{"All 5 criteria scored 1-5?"}
        EVAL --> SC
        SC --> GSC
        GSC -->|No| SC
        GSC -->|Yes| BTN_EL(["Mark eligible"])
        BTN_EL --> EL["eligible"]
        GSC -->|Partial| BTN_RV(["Request revision"])
        BTN_RV --> RMOD["Modal: Requirements >= 10 chars"]
        RMOD --> RR
        BTN_ADM(["Assign to Dr. Mendoza"])
        BTN_ADM --> REASSIGN["Queue assigned_to updated<br/>DOST admin only"]
    end

    EL --> MATCH
    EL --> SHORT
    EL --> COMM

    subgraph Matching["Matching module"]
        MATCH["Select Eligible research row"]
        NEED["Government need dropdown open needs"]
        GM{"Research + need both selected?"}
        MATCH --> NEED
        NEED --> GM
        GM -->|No: toast| MATCH
        GM -->|Yes| BTN_MAT(["Create documented match"])
        BTN_MAT --> MAT["matched<br/>need status matched"]
    end

    subgraph Shortlist["Matching module — lower panel"]
        SHORT["Eligible shortlist list"]
        BTN_SL(["Shortlist"])
        SHORT --> BTN_SL
        BTN_SL --> SL["shortlisted"]
    end

    subgraph Commercialization["Commercialization panel"]
        COMM["Per commercialization case"]
        BTN_REF(["Refer to TAPI"])
        BTN_NDA(["Approve NDA"])
        BTN_RD(["Verify rights DOST"])
        BTN_AG(["Record agreement"])
        COMM --> BTN_REF
        COMM -->|nda_pending| BTN_NDA
        BTN_NDA --> NDAOK["nda_approved"]
        COMM -->|rights_verification| BTN_RD
        BTN_RD --> NEGCHK{"Student rights verified?"}
        NEGCHK -->|Both| NEG["negotiation"]
        COMM -->|negotiation| BTN_AG
        GAG{"Prompt summary >= 20 chars?"}
        BTN_AG --> GAG
        GAG -->|Yes| AG["agreement_signed"]
    end

    classDef gate fill:#fff3cd,stroke:#b8860b
    class SACT,GSC,GM,NEGCHK,GAG gate
```

### Government — needs, citizen validation, pilot, adoption

```mermaid
flowchart TD
    subgraph Needs["Needs intake module"]
        NF["Problem title required min 5<br/>Location optional<br/>Urgency: Routine / Seasonal / Long-term<br/>Desired outcome optional"]
        BTN_NN(["Submit government need"])
        NF --> BTN_NN
        BTN_NN --> OPEN["need: open"]
    end

    subgraph CitizenPath["Citizen reports module"]
        CRSEL["Select citizen report row"]
        ST{"Report status?"}
        CRSEL --> ST
        ST -->|submitted| B1(["Mark under review"])
        ST -->|submitted or under_review| B2(["Validate report"])
        ST -->|any except rejected| B3(["Convert to government need"])
        ST -->|any except converted| B4(["Reject report"])
        B1 --> UR["under_review"]
        B2 --> VAL["validated"]
        B3 --> OPEN
        B4 --> GREJ{"Prompt note >= 10 chars?"}
        GREJ -->|Yes| REJ["rejected"]
    end

    OPEN --> MATCHED["need: matched via DOST"]

    subgraph Matched["Matched research module"]
        MATCHED --> MR["Select matched row"]
        GEI{"government_interest set?"}
        MR --> GEI
        GEI -->|No| BTN_EI(["Express interest"])
        BTN_EI --> EI["metadata.government_interest<br/>student notified"]
        GEI -->|Yes| PP
        EI --> PP
        PP["Pilot location required min 3<br/>Duration weeks 1-104 default 12<br/>Success criteria required min 10"]
        BTN_PP(["Create pilot proposal"])
        PP --> BTN_PP
        BTN_PP --> PROP["pilot: proposed"]
    end

    subgraph PilotDash["Pilot dashboard module"]
        PROP --> CLR{"All 4 clearance checkboxes?<br/>Legal, Privacy, Cybersecurity, Procurement"}
        CLR -->|No| DIS(["Approve pilot disabled"])
        CLR -->|Yes| BTN_AP(["Approve pilot"])
        BTN_AP --> ACT["pilot: active<br/>submission: pilot<br/>need: in_pilot"]
        ACT --> MS["Mark complete per milestone x3"]
        MS --> GFB{"All milestones done?"}
        GFB -->|Yes| FB["Pilot feedback textarea >= 20"]
        FB --> BTN_SFB(["Submit feedback"])
        FB --> BTN_RI(["Request improvement"])
        BTN_SFB --> FS["feedback_submitted"]
        FS --> BTN_RFA(["Recommend for adoption"])
        BTN_RFA --> RFA["ready_for_adoption"]
        ACT --> DISC["Open discussion"]
        DISC --> BTN_PM(["Post message required input"])
    end

    subgraph Adoption["Adoption module"]
        RFA --> FIN["Optional: Adoption note"]
        BTN_FA(["Finalize adoption"])
        FIN --> BTN_FA
        BTN_FA --> AD["pilot: adopted<br/>submission: adopted<br/>need: fulfilled"]
    end

    classDef gate fill:#fff3cd,stroke:#b8860b
    class ST,GEI,CLR,GFB,GREJ gate
```

### Citizen — report and track

```mermaid
flowchart TD
    subgraph Report["Report a problem module"]
        F["Problem title min 5 required<br/>Description min 20 required<br/>Location optional"]
        GSIGN{"Signed in?"}
        F --> GSIGN
        GSIGN -->|No| BLOCK["Toast: Sign in to submit"]
        GSIGN -->|Yes| BTN_SUB(["Submit report"])
        BTN_SUB --> SUB["report: submitted"]
    end

    SUB --> AUTO["Auto-navigate Track status"]

    subgraph Track["Track status module"]
        AUTO --> LIST["Read-only list per report"]
        LIST --> BADGE["Status badges:<br/>Submitted, Under review, Validated, etc."]
    end

    SUB --> GOV["Government portal Citizen reports<br/>see Government flowchart"]

    classDef gate fill:#fff3cd,stroke:#b8860b
    class GSIGN gate
```

### Company — discovery, NDA, EOI, negotiation

```mermaid
flowchart TD
    subgraph Discovery["Discovery module"]
        CARD["Per research card"]
        GV{"visibility?"}
        CARD --> GV
        GV -->|public_summary| BTN_EOI(["Express interest"])
        BTN_EOI --> RV["rights_verification case"]
        GV -->|protected_access| BTN_REQ(["Request access"])
        BTN_REQ --> ACC
    end

    subgraph Access["Access module — NDA"]
        ACC["Select protected research<br/>Purpose of access textarea"]
        GPUR{"Purpose >= 20 chars?"}
        ACC --> GPUR
        GPUR -->|No| ACC
        GPUR -->|Yes| BTN_NDA(["Submit NDA request"])
        BTN_NDA --> NDA["case: nda_pending"]
    end

    NDA --> DOST["DOST: Approve NDA"]
    DOST --> NDAOK["nda_approved"]

    subgraph Interest["Interest module"]
        NDAOK --> SEL["Select approved NDA case row"]
        ITYPE["Interest type select:<br/>Licensing / Sponsorship / Investment / Acquisition"]
        GINT{"validateInterestType?"}
        SEL --> ITYPE
        ITYPE --> GINT
        GINT -->|Yes| BTN_EOIS(["Submit EOI"])
        BTN_EOIS --> RV
    end

    subgraph Agreements["Agreements module"]
        RV --> STU["Student mobile: Verify my rights"]
        RV --> DDOST["DOST: Verify rights DOST"]
        STU --> BOTH{"Both rights flags true?"}
        DDOST --> BOTH
        BOTH -->|Yes| NEG["negotiation"]
        NEG --> MSG["Negotiation message >= 10 chars"]
        BTN_PM(["Post message"])
        MSG --> BTN_PM
        NEG --> PROP["Propose terms prompt >= 20 chars"]
        BTN_PT(["Propose agreement terms"])
        PROP --> BTN_PT
        DDOST --> BTN_RA(["Record agreement DOST prompt >= 20"])
        BTN_RA --> AG["agreement_signed"]
    end

    classDef gate fill:#fff3cd,stroke:#b8860b
    class GV,GPUR,GINT,BOTH gate
```

### Student — opportunities (match and commercialization)

```mermaid
flowchart TD
    subgraph Opp["Opportunities tab /mobile/"]
        MC["Match card when DOST match exists"]
        GACC{"student_match_acceptance absent?"}
        MC --> GACC
        GACC -->|Yes| BTN_AM(["Accept match"])
        GACC -->|No| DONE["Badge: Match accepted"]
        BTN_AM --> GN["Government notified"]

        CC["Commercialization case rights_verification"]
        GVR{"rights.student already true?"}
        CC --> GVR
        GVR -->|No| BTN_VR(["Verify my rights"])
        GVR -->|Yes| WAIT["Await DOST verify for negotiation"]
        BTN_VR --> RS["rights.student set"]
        RS --> NEGCHK{"rights.dost also true?"}
        NEGCHK -->|Yes| NEG["case: negotiation"]
    end

    classDef gate fill:#fff3cd,stroke:#b8860b
    class GACC,GVR,NEGCHK gate
```

---

## 1. Student (Mobile `/mobile/`)

Demo: `maria.santos@student.umak.edu.ph`

### 1.1 Login

- **Where:** `/mobile/login.html`
- **Required:** Email + password
- **Button:** Sign in
- **Before next:** Valid Supabase session
- **Result:** Home tab loads

### 1.2 Start or continue submission

- **Where:** Research tab
- **Button:** **New submission** (no draft) or **Continue draft** (existing draft / `co_author_pending` / `returned_for_correction`)
- **Gate:** `assertCanEditSubmission` — only owner; statuses `draft`, `co_author_pending`, `returned_for_correction` are editable
- **Result:** Six-step submission wizard opens

---

### Submission wizard — six steps

Footer on every step: **Back** (disabled on step 1) · **Continue** (steps 1–5) or **Submit for verification** (step 6).

#### Step 1 — Details

- **Where:** Mobile → Submit wizard → Step 1 of 6 — **Details**
- **Required:** **Research title** (trimmed, non-empty); **Field of study** optional; **Abstract** optional
- **HTML:** `title` `required` `maxlength="200"`
- **Button:** **Continue**
- **Before next:** Title must be non-empty (toast: *"Enter a research title."*)
- **Gate:** On continue, creates draft if new (`createDraft`) and saves via `updateSubmission`
- **Result:** Draft row in DB; advances to step 2

#### Step 2 — Files

- **Where:** Step 2 — **Files**
- **Required:** **Research paper (PDF)** — optional to advance step, **required before final submit**; **Prototype or demo URL** optional (`type="url"`)
- **HTML:** `accept="application/pdf,.pdf"`
- **Button:** **Continue**
- **Before next:** Step 2 does **not** block Continue without PDF; upload happens only if file selected
- **Gate:** If file chosen: must be PDF (`application/pdf`); SHA-256 hash recorded
- **Blocks submit later if:** No version with `paper_file_path` or `document_hash` at submit time
- **Result:** `research_versions` row when PDF uploaded

#### Step 3 — Authors

- **Where:** Step 3 — **Authors**
- **Required:** Co-authors **optional** (0 allowed); to add: **Co-author name** + **Co-author email** (`type="email"`)
- **Button:** **Add co-author** (inline) · **Continue** (footer)
- **Before next:** Must complete step 1 first to have `submissionId` (toast: *"Save details first — go back to step 1."* if adding without draft)
- **Gate:** `addCoAuthor` requires both name and email; duplicate email rejected
- **Blocks submit later if:** Any co-author still `pending` → status `co_author_pending` instead of `school_review` (student may still submit)
- **Result:** `co_authors` row `pending`; invitation notification sent

#### Step 4 — Visibility

- **Where:** Step 4 — **Visibility**
- **Required:** One radio (default **Confidential review**)
- **Options:** Public summary · Protected access · Confidential review · Full public
- **Button:** **Continue**
- **Before next:** Always enabled; saves selected visibility on continue
- **Result:** `research_submissions.visibility` updated

#### Step 5 — Review

- **Where:** Step 5 — **Review**
- **Required:** None (read-only summary)
- **Button:** **Continue**
- **Before next:** Submission must exist (earlier steps)
- **Shows:** Paper version, co-author count (pending), visibility
- **Result:** Advances to step 6

#### Step 6 — Submit (terms)

- **Where:** Step 6 — **Submit**
- **Required:** Scroll terms to bottom · checkbox **"I have read and agree to the terms and conditions"**
- **Button:** **Submit for verification** (footer; disabled until checkbox checked)
- **Before next:**
  1. Scroll T&C body to end (hint: *"Scroll to read"* → *"Read complete"*) OR content fits viewport
  2. Checkbox enabled only after scroll gate
  3. Checkbox must be checked
- **Gate:** Opens **submitter eGov verify flow** (does not submit until verify flow completes)
- **Result:** See §1.3

---

### 1.3 Submitter eGov verification (after step 6)

Four steps inside overlay (`submitter-verify`).

#### Verify step 1 — Submission review

- **Where:** Verification 1 of 4 — **Submission review**
- **Required:** None (read-only)
- **Button:** **Back** (closes wizard) · **Continue to attestation**
- **Result:** Step 2

#### Verify step 2 — Submitter attestation

- **Where:** **Submitter attestation**
- **Required:** Scroll consent text · checkbox **"I attest that this submission is accurate and agree to the verification steps."**
- **Button:** **Back** · **I attest — continue** (disabled until scroll + checkbox)
- **Before next:** Same scroll-to-bottom gate as T&C
- **Result:** Step 3

#### Verify step 3 — Identity

- **Where:** **Verify your identity** (simulated eGovPH)
- **Required:** None
- **Button:** **Verify identity** → *Verifying…* (~1.8s) → **Continue**
- **Before next:** Face simulation must reach success
- **Result:** Step 4

#### Verify step 4 — Electronic signature

- **Where:** **Electronic signature**
- **Button:** **Submit for verification** (shows *Submitting…* while busy)
- **Gate (service layer):**
  - Title non-empty
  - PDF uploaded (`paper_file_path` or `document_hash`)
- **Result:**
  - Pending co-authors → `co_author_pending`
  - No pending co-authors → `school_review` + `school_verification` queue + 10-day adviser deadline

---

### 1.4 Re-submit after co-authors resolve

- **Where:** Research → **Continue draft** on `co_author_pending` record
- **Required:** Same wizard; re-run step 6 + submitter verify
- **Gate:** All co-authors must be `confirmed` or `declined` (not `pending`) for `school_review`
- **Result:** `school_review` + school queue

### 1.5 Start independent review (escalation path)

- **Where:** Research → submitted card with status `school_review`
- **Button:** **Start Independent Review**
- **Before next:** `metadata.school_review.escalation_level === "independent_eligible"` (auto after escalation + 7 days, or school allows track)
- **Result:** `independent_track` → enters DOST pipeline

### 1.6 Opportunities tab

- **Where:** Bottom nav → **Opportunities**
- **Match card — Required:** None
- **Button:** **Accept match**
- **Before next:** DOST match exists; student has not yet accepted (`metadata.student_match_acceptance` absent)
- **Result:** Government notified; badge **Match accepted**

- **Commercialization — Required:** None
- **Button:** **Verify my rights**
- **Before next:** Case in `rights_verification` and `rights.student` not yet true
- **Result:** Student rights flag set; advances to `negotiation` when DOST also verifies

---

## 2. Co-author (Mobile `/mobile/`)

Demo: `juan.delacruz@umak.edu.ph`

### 2.1 Receive invite

- **Where:** Notifications tab
- **Shows:** Invite card with research preview
- **Buttons:** **Review & confirm** · **Decline**

### 2.2 Decline path

- **Button:** **Decline**
- **Result:** `co_authors.status` → `declined`; no verify flow

### 2.3 Confirm path — four-step verify

Triggered by **Review & confirm** → `coauthor-verify` overlay.

#### Step 1 — Research preview

- **Button:** **Cancel** · **Continue to consent**
- **On load error:** **Cancel** · **Continue anyway**

#### Step 2 — Co-author participation

- **Required:** Scroll consent · checkbox **"I consent to participate as a co-author and agree to the verification steps."**
- **Button:** **Decline** · **I agree — continue** (disabled until scroll + checkbox)

#### Step 3 — Identity

- **Button:** **Verify identity** → **Continue**

#### Step 4 — Electronic signature

- **Button:** **Complete confirmation**
- **Result:** `co_authors.status` → `confirmed`; eGov metadata stored

> **Note:** Auto-advance submission to `school_review` when all confirm is **not** implemented — primary submitter must re-submit.

---

## 3. Adviser (School portal `/school-portal/`)

Demo: `ana.reyes@umak.edu.ph` · Module: **Verification**

### 3.1 Open queue

- **Where:** Sidebar → **Verification**
- **Required:** Select a row in **Verification queue**
- **Result:** Detail panel loads

### 3.2 Review detail (read-only fields)

Shows: student, authors, visibility, deadline chip, pending co-author warning (informational only).

### 3.3 Affirm

- **Button:** **Affirm submission**
- **Before next:** Queue item selected; not busy
- **Gate:** None on pending co-authors (adviser may still affirm)
- **Result:** `compliance_review` · `school_compliance` queue created

### 3.4 Return for correction

- **Button:** **Return for correction**
- **Modal required:** **Correction notes** textarea
- **Button:** **Send to student** (modal) · **Cancel**
- **Gate:** Comment trimmed ≥ **10 characters** (*"Add at least 10 characters…"*)
- **Result:** `returned_for_correction` · student notified on mobile

---

## 4. Research office (School portal)

Demo: `research.office@umak.edu.ph`

### 4.1 Endorsement queue

- **Where:** Sidebar → **Endorsement** (compliance)
- **Required:** Select submission in **Ready for DOST**
- **Button:** **Endorse to DOST**
- **Before next:** Status `compliance_review`
- **Result:** `dost_screening` · `dost_screening` queue

### 4.2 Escalation queue

- **Where:** Sidebar → **Escalation** (research office role only)
- **Required:** Select escalated row

| Action | Button | Required input | Gate | Result |
|--------|--------|----------------|------|--------|
| Affirm as school head | **Confirm submission** | — | — | `compliance_review` |
| Reassign | **Assign another reviewer** | — | Uses current adviser as reassigned | New 10-day deadline |
| Return | **Request corrections** | Notes ≥10 chars | `validateCorrectionComment` | `returned_for_correction` |
| Reject | **Record rejection** | Reason ≥10 chars | Same validator | `withdrawn` |
| Independent track | **Allow independent track** | — | — | `independent_track` |

Modal buttons for return/reject: **Submit** · **Cancel**

---

## 5. DOST evaluator (`/dost-portal/`)

Demo: `evaluator@dost.gov.ph`

### 5.1 Screening queue

- **Where:** **Screening** → **Awaiting screening**
- **Required:** Select submission

| Action | Button | Required input | Gate | Result |
|--------|--------|----------------|------|--------|
| Pass | **Pass screening** | — | — | `dost_review` · `dost_evaluation` queue |
| Return | **Return for revision** | **Revision notes** ≥10 chars | `validateRevisionComment` | `revision_requested` |

Modal: **Send to student** · **Cancel**

### 5.2 Technical evaluation queue

- **Where:** **Evaluation** → **Technical review**
- **Required:** Scorecard — all five criteria **1–5** (step 0.1 allowed):

| Criterion | Input |
|-----------|--------|
| Feasibility | `min="1"` `max="5"` `step="0.1"` |
| Originality | same |
| Usefulness | same |
| Readiness | same |
| Scalability | same |

- **Button:** **Mark eligible**
- **Gate:** `validateScorecard` — every criterion required, each 1–5
- **Result:** `eligible`

- **Button:** **Request revision**
- **Modal required:** **Requirements** textarea ≥10 chars; scores saved with request
- **Result:** `revision_requested`

- **Button (DOST admin only):** **Assign to Dr. Mendoza**
- **Result:** Queue `assigned_to` updated

### 5.3 Problem matching

- **Where:** **Matching** module
- **Required:**
  1. Select row under **Eligible research**
  2. **Government need** dropdown (open needs only)
- **Button:** **Create documented match**
- **Gate:** Both research and need selected (toast if missing)
- **Result:** Submission `matched` · need `matched`

### 5.4 Shortlist (same module, lower panel)

- **Where:** **Eligible — shortlist** list
- **Button:** **Shortlist** (per row)
- **Before next:** Status `eligible`
- **Result:** `shortlisted`

### 5.5 Commercialization panel

- **Referral:** **Refer to TAPI** (disabled if already referred)
- **Case actions (per status):**

| Status | Button | Required | Gate | Result |
|--------|--------|----------|------|--------|
| `nda_pending` | **Approve NDA** | — | — | `nda_approved` |
| `rights_verification` | **Verify rights (DOST)** | — | Student must verify first for negotiation | `rights.dost` set; may → `negotiation` |
| `negotiation` | **Record agreement** | Browser prompt summary ≥20 chars | `validateAgreementSummary` | `agreement_signed` |

---

## 6. Citizen reporter (`/citizen-report-portal/`)

Demo: `citizen@example.ph`

### 6.1 Submit report

- **Where:** **Report a problem**
- **Required:**
  - **Problem title** — `minlength="5"` (service: ≥5 chars)
  - **Description** — `minlength="20"` (service: ≥20 chars)
  - **Location** — optional
- **Button:** **Submit report**
- **Before next:** Signed in (`canUseLiveCitizenReports`)
- **Result:** Report `submitted` · auto-navigate to **Track status**

### 6.2 Track status

- **Where:** **Track status**
- **Required:** None (read-only list)
- **Shows:** Status badge per report (`Submitted`, `Under review`, `Validated`, etc.)

---

## 7. Government planner (`/government-portal/`)

Demo: `planner@lgu-makati.gov.ph`

### 7.1 Post government need (direct)

- **Where:** **Needs intake**
- **Required:**
  - **Problem title** — `required` `minlength="5"`
  - **Location / affected area** — optional
  - **Urgency** — select: Routine / Seasonal / Long-term (default routine)
  - **Desired outcome** — optional textarea
- **Button:** **Submit government need**
- **Result:** Need `open` (published to matching pool)

### 7.2 Citizen report validation

- **Where:** **Citizen reports**
- **Required:** Select report row

| Status | Buttons available |
|--------|-------------------|
| `submitted` | **Mark under review** · **Validate report** · **Convert to government need** · **Reject report** |
| `under_review` | **Validate report** · **Convert** · **Reject** |
| `validated` | **Convert** · **Reject** |

- **Reject:** Modal **Reject** → browser prompt note ≥ **10 characters**
- **Convert:** **Convert to government need** — no extra fields
- **Result:** Report `converted_to_need` / `validated` / `rejected` / `under_review`; new or linked need `open`

### 7.3 Matched research

- **Where:** **Matched research**
- **Button:** **Express interest**
- **Before next:** DOST match exists; interest not yet expressed
- **Result:** `metadata.government_interest` set; student notified

### 7.4 Create pilot proposal (after interest)

- **Required:**
  - **Pilot location** — `required` `minlength="3"`
  - **Duration (weeks)** — `min="1"` `max="104"` (default 12)
  - **Success criteria** — `required` `minlength="10"`
- **Button:** **Create pilot proposal**
- **Gate:** `validatePilotProposal`
- **Result:** Pilot `proposed`

### 7.5 Pilot dashboard

- **Where:** **Pilot dashboard**

**Approve pilot** (status `proposed`):

- **Required:** All four clearance checkboxes:
  - Legal review
  - Privacy review
  - Cybersecurity review
  - Procurement / local approval
- **Button:** **Approve pilot** (disabled until all checked)
- **Result:** Pilot `active` · submission `pilot` · need `in_pilot`

**During active pilot:**

- **Milestones:** Checkbox **Mark complete** per milestone (3 default milestones)
- **Feedback** (when all milestones done + status allows):
  - **Pilot feedback** textarea — ≥ **20 characters**
  - **Submit feedback** · **Request improvement**
- **Recommend:** **Recommend for adoption** (after `feedback_submitted`)
- **Discussion:** **Open discussion** → message input `required` → **Post message**

### 7.6 Adoption workflow

- **Where:** **Adoption**
- **Required (finalize):** Pilot status `ready_for_adoption`
- **Optional:** **Adoption note**
- **Button:** **Finalize adoption**
- **Result:** Pilot `adopted` · submission `adopted` · need `fulfilled`

---

## 8. Private company (`/private-company-portal/`)

Demo: `partner@agritech-demo.ph`

### 8.1 Discovery

- **Where:** **Discovery**
- **Per research card:**

| Visibility | Button | Path |
|------------|--------|------|
| `public_summary` | **Express interest** | Direct EOI → `rights_verification` |
| `protected_access` | **Request access** | Jumps to Access form with research pre-selected |

### 8.2 Protected access (NDA)

- **Where:** **Access**
- **Required:**
  - **Research record** — select (protected research only)
  - **Purpose of access** — ≥ **20 characters** (`validateNdaPurpose`)
- **Button:** **Submit NDA request**
- **Result:** Case `nda_pending`

### 8.3 Expression of interest

- **Where:** **Interest**
- **Required:** **Interest type** select (Licensing / Sponsorship / Investment / Acquisition)
- **Button:** **Submit EOI** (on approved NDA case row)
- **Gate:** Case `nda_approved` for protected research; `validateInterestType`
- **Result:** `rights_verification`

### 8.4 Agreements / negotiation

- **Where:** **Agreements**
- **Negotiation message:** ≥10 chars · **Post message**
- **Propose terms:** Browser prompt ≥20 chars · **Propose agreement terms**
- **Result:** Messages stored; DOST records final agreement separately

---

## Mermaid diagrams (legacy index)

All flowcharts are consolidated in **[Detailed flowcharts](#detailed-flowcharts)** at the top of this document:

| Flow | Section |
|------|---------|
| Master end-to-end (all actors) | Master — end-to-end |
| Student submission wizard + submitter verify | Student — submission wizard · submitter eGov verify |
| Co-author invite → confirmation | Co-author — invite to confirmation |
| School verification, deadlines, escalation, endorse | School — verification, deadlines, escalation, endorse |
| DOST screening → evaluation → match → commercialization | DOST — screening, evaluation, matching, shortlist, commercialization |
| Government needs, pilot, adoption | Government — needs, citizen validation, pilot, adoption |
| Citizen report path | Citizen — report and track |
| Company commercialization | Company — discovery, NDA, EOI, negotiation |
| Student opportunities | Student — opportunities |

---

## Validation quick reference

| Location | Rule |
|----------|------|
| Research title | Required trim; max 200 chars |
| PDF upload | Required at submit; PDF MIME only |
| Co-author add | Name + email required |
| T&C / consent scroll | Scroll to bottom or content fits; then checkbox |
| Adviser / school return | Correction notes ≥10 chars |
| DOST screening/eval return | Revision notes ≥10 chars |
| DOST scorecard | 5 criteria × score 1–5 (0.1 step in UI) |
| Citizen report | Title ≥5; description ≥20 |
| Government need | Title ≥5 |
| Citizen report reject | Note ≥10 |
| Pilot proposal | Location ≥3; weeks 1–104; criteria ≥10 |
| Pilot feedback | ≥20 chars |
| Pilot approve | All 4 clearance checkboxes |
| NDA purpose | ≥20 chars |
| Negotiation message | ≥10 chars |
| Agreement summary | ≥20 chars |

---

## Known UI limitations (same as system-flow)

- Co-author all-confirmed does **not** auto-advance; student must re-submit.
- `revision_requested` not in mobile draft editor list.
- DOST **Record agreement** / company **Propose agreement** use `window.prompt` (min length enforced in service layer for DOST finalize).
- Adviser may **Affirm submission** even when co-author confirmations are still pending.

For status transitions and demo script, see [system-flow.md](system-flow.md).
