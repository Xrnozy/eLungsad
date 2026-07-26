# eLunsad Application Features

A cleaner implementation is **one mobile app(simulation of mobile on web broswer) for students** and **one role-based web portal** for schools, DOST, government adopters, and private companies. The web portal changes its modules depending on the logged-in organization.

## 1. Student Mobile App

### Main navigation

| Tab               | Purpose                                                                            |
| ----------------- | ---------------------------------------------------------------------------------- |
| **Home**          | Shows submission progress, pending actions, matches, reminders, and announcements. |
| **My Research**   | Contains drafts, submitted studies, archived versions, and pilot projects.         |
| **Opportunities** | Displays government problems and programs that match the student’s research.       |
| **Notifications** | Shows co-author requests, reviewer comments, deadlines, and status updates.        |
| **Profile**       | Contains verified identity, school affiliation, credentials, and privacy settings. |

### Important screens and buttons

| Feature or button                | Purpose                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------- |
| **Submit New Research**          | Starts the research-submission process.                                               |
| **Continue Draft**               | Opens an unfinished submission.                                                       |
| **Upload Research Paper**        | Uploads the PDF and supporting documents.                                             |
| **Add Prototype or Demo**        | Adds a prototype link, source repository, images, or demonstration video.             |
| **Add Co-authors**               | Invites verified contributors to confirm their participation.                         |
| **Send Confirmation Request**    | Sends an eMessage notification to each co-author.                                     |
| **Choose Visibility**            | Selects public summary, protected access, confidential review, or full public access. |
| **Submit for Verification**      | Finalizes the record and sends it to the institution or independent track.            |
| **View Secure Record**           | Shows the document hash, timestamp, authors, and recorded version.                    |
| **Create New Version**           | Uploads an improved version without deleting the original record.                     |
| **View Version History**         | Displays changes, timestamps, and previous research versions.                         |
| **Respond to Comments**          | Allows the student to answer questions or submit requested corrections.               |
| **Request Alternative Verifier** | Used when the adviser is unavailable, has declined, or has not responded.             |
| **File Authorship Dispute**      | Reports incorrect authorship claims or unauthorized use of the project.               |
| **Escalate Verification**        | Sends a delayed or disputed submission to the research office or higher authority.    |
| **Accept Match**                 | Allows the student team to express interest in a government problem or pilot.         |
| **Withdraw Submission**          | Stops the current evaluation while preserving the recorded research version.          |

### Important mobile UI elements

* **Submission stepper:** Details → Files → Authors → Visibility → Review → Submit
* **Status badges:** Draft, Co-author Pending, School Review, DOST Review, Shortlisted, Pilot, Adopted
* **Action-needed banner:** Clearly shows what the student must do next
* **Research timeline:** Displays every verification, comment, decision, and status change
* **Match cards:** Show the government need, agency, location, relevance score, and deadline
* **Secure record card:** Displays the research ID, version, hash, timestamp, and confirmed authors
* **Deadline countdown:** Shows remaining time for confirmations, revisions, or applications

---

# 2. Shared Web Portal Elements

These should appear across the school, DOST, LGU, agency, and private-company portals.

| Element                          | Purpose                                                                                |
| -------------------------------- | -------------------------------------------------------------------------------------- |
| **Dashboard**                    | Gives an overview of pending reviews, active pilots, matches, and important deadlines. |
| **Sidebar Navigation**           | Provides access to the modules allowed for the user’s role.                            |
| **Global Search**                | Finds research, students, institutions, problems, pilots, or organizations.            |
| **Filters**                      | Filters by status, field, school, location, technology-readiness level, or date.       |
| **Review Queue**                 | Lists records waiting for action.                                                      |
| **Research Detail Panel**        | Shows the abstract, authors, files, prototype, timeline, visibility, and disclosures.  |
| **Activity Log**                 | Records who viewed, reviewed, approved, edited, or returned a submission.              |
| **Notifications Center**         | Shows new assignments, comments, deadlines, disputes, and pilot updates.               |
| **Reports and Export**           | Generates summaries and downloadable reports for authorized users.                     |
| **Role and Permission Settings** | Controls what evaluators, coordinators, and administrators may access.                 |

---

# 3. School or Institutional Web Portal

| Feature or button                 | Purpose                                                                                |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| **Verification Queue**            | Lists submissions waiting for institutional confirmation.                              |
| **Verify Student and Enrollment** | Confirms that the researchers belong to the institution.                               |
| **Verify Research Record**        | Confirms that the project was submitted, defended, or recognized by the school.        |
| **Affirm Submission**             | Confirms the adviser or institution’s acknowledgement.                                 |
| **Request Correction**            | Returns the submission with specific comments.                                         |
| **Assign Alternative Verifier**   | Transfers verification to the research coordinator, chairperson, or authorized office. |
| **Declare Conflict of Interest**  | Prevents a reviewer with a personal or financial conflict from deciding the case.      |
| **Open Independent Review**       | Sends a formal dispute to an ethics, integrity, or IP review panel.                    |
| **Compliance Checklist**          | Reviews ethics clearance, consent, privacy, ownership, and disclosure requirements.    |
| **Endorse to DOST**               | Sends an institution-endorsed submission to the DOST pipeline.                         |
| **Allow Independent Track**       | Records that the research may continue without institutional endorsement.              |
| **Escalation Queue**              | Handles adviser delays, refusal, disputes, and institutional non-response.             |
| **Recognition Records**           | Tracks successful student research, pilots, awards, and institutional contributions.   |

---

# 4. DOST Web Portal

| Feature or button              | Purpose                                                                                         |
| ------------------------------ | ----------------------------------------------------------------------------------------------- |
| **Completeness Screening**     | Checks whether all required information and files are present.                                  |
| **Assign Evaluator**           | Sends the submission to the appropriate technical reviewer.                                     |
| **Technical Review**           | Evaluates feasibility, originality, usefulness, readiness, and scalability.                     |
| **Similarity Review**          | Compares related projects without automatically treating similarity as plagiarism.              |
| **IP and Disclosure Review**   | Checks ownership declarations, prior publication, confidentiality, and commercial restrictions. |
| **Evaluation Scorecard**       | Gives reviewers a standardized scoring rubric.                                                  |
| **Request Revision**           | Returns the research with clear technical requirements.                                         |
| **Mark Eligible**              | Allows the research to enter matching and shortlisting.                                         |
| **Shortlist Research**         | Selects promising research for discussion or pilot consideration.                               |
| **Problem Matching**           | Matches research with government, LGU, and agency needs.                                        |
| **Create Collaboration Group** | Connects similar or complementary research teams.                                               |
| **Recommend for Pilot**        | Sends selected research to a potential government adopter.                                      |
| **Commercialization Referral** | Refers suitable projects to DOST-TAPI or another authorized commercialization office.           |
| **Decision History**           | Keeps a transparent record of reviewer scores, comments, and decisions.                         |

---

# 5. Government Adopter, LGU, or Agency Web Portal

| Feature or button          | Purpose                                                                                  |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| **Post a Government Need** | Submits a real operational or community problem.                                         |
| **Needs Intake Form**      | Records the location, affected users, urgency, budget range, and desired outcome.        |
| **View Matched Research**  | Shows research recommended for the posted problem.                                       |
| **Express Interest**       | Tells DOST and the student team that the agency wants a discussion.                      |
| **Start Discussion**       | Opens a controlled collaboration space between stakeholders.                             |
| **Create Pilot Proposal**  | Defines the pilot location, duration, responsibilities, resources, and success measures. |
| **Clearance Checklist**    | Tracks legal, privacy, cybersecurity, procurement, and local approval requirements.      |
| **Approve Pilot**          | Authorizes the controlled testing stage.                                                 |
| **Pilot Dashboard**        | Tracks milestones, evidence, issues, expenses, and performance indicators.               |
| **Submit Pilot Feedback**  | Records findings from officials, users, and implementers.                                |
| **Request Improvement**    | Returns the solution for revision and retesting.                                         |
| **Recommend Adoption**     | Marks the pilot as successful and ready for implementation.                              |
| **Scale or Replicate**     | Proposes expansion to other locations or agencies.                                       |

---

# 6. Private Company and Commercialization Web Portal

| Feature or button                 | Purpose                                                                          |
| --------------------------------- | -------------------------------------------------------------------------------- |
| **Research Discovery**            | Browses public or commercialization-ready research.                              |
| **Request Protected Access**      | Requests permission to view confidential technical information.                  |
| **Submit NDA Request**            | Starts a protected-access process when required.                                 |
| **Expression of Interest**        | Formally tells the rights holders that the company is interested.                |
| **Rights-Holder Verification**    | Confirms the students, school, sponsors, and other legitimate owners.            |
| **Request Meeting**               | Schedules a discussion facilitated by DOST or DOST-TAPI.                         |
| **Negotiation Workspace**         | Stores proposals, comments, terms, and approved documents.                       |
| **Licensing Proposal**            | Proposes permission to use or commercialize the technology.                      |
| **Pilot or Sponsorship Proposal** | Offers support for testing, development, or implementation.                      |
| **Investment Proposal**           | Proposes funding without automatically transferring ownership.                   |
| **Agreement Tracker**             | Tracks negotiation, legal review, signatures, obligations, and expiration dates. |
| **Revenue-Sharing Record**        | Records approved benefits owed to legitimate rights holders.                     |

A company should not have a direct **“Buy Research”** button. Use **Expression of Interest → Rights Verification → Facilitated Negotiation → Licensing, Sponsorship, Acquisition, or Investment** so ownership and student rights are properly reviewed.

## Recommended dashboard cards

Keep the dashboards simple by showing only:

* **Pending Actions**
* **Research Status**
* **New Matches**
* **Upcoming Deadlines**
* **Active Discussions**
* **Pilot Progress**
* **Recent Notifications**

This structure covers your complete flow without making the mobile or web application feel overloaded.
