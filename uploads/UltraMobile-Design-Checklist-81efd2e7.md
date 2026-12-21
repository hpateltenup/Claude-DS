# Ultra Mobile – Design Completeness Checklist

## How to use this file

You already designed the Ultra Mobile screens from `UltraMobile-Design-Brief.md`. This checklist lists **every feature, state, text and rule** that exists in the current Ultra Mobile app code. Use it to audit the design.

For each item, report one of:
- ✅ **Present**: the design shows it correctly.
- ⚠️ **Different**: the design shows it, but it differs from this checklist (say how).
- ❌ **Missing**: the design doesn't show it.
- ➕ **Extra**: the design shows something that is **not** in this checklist (list these separately at the end).

Rules for the audit:
- This checklist is the source of truth for **behavior and content**. Visual style (colours, spacing, typography, card shapes) may differ freely.
- Do **not** add features that aren't listed here. Anything extra must be reported as ➕ so the team can decide.
- Items marked **(not confirmed)** come from a shared component or the backend. The design may show them, but the exact text and layout are placeholders.

Finish with a summary table: count of ✅ / ⚠️ / ❌ / ➕ and a list of every ⚠️, ❌ and ➕ item with its ID.

---

## A. Global

| ID | Item | Expected |
|---|---|---|
| A1 | Portal header | Existing SPIFD header + navy menu bar above the page. Not redesigned |
| A2 | Ultra Mobile logo | Purple "ultra" wordmark with globe, "MOBILE" below, in the page header card |
| A3 | Languages | All screens work in English and Spanish (Spanish text ~30% longer) |
| A4 | Layout | Two columns: main (~70%) + side Purchase Details (~30%). Stacks on narrow screens |
| A5 | Loading overlay | Full-page overlay with heading + message |
| A6 | Loading messages | "Logging in into our system..." · "Getting Brand info...Please wait" · "Looking up customer...Please wait" · "Performing Order Payment." · "Receipt Retrieval." |
| A7 | Toasts | Success (green), error (red), warning styles |
| A8 | Currency format | Always 2 decimals: `$26.00` |
| A9 | Phone format | Always `(XXX) XXX-XXXX` |
| A10 | Small SPIFD banner | Under Purchase Details on Screens 1 and 2 |

---

## B. Screen 1 – Subscriber Lookup

### B1. Header card
| ID | Item | Expected |
|---|---|---|
| B1.1 | Title | "Subscriber Lookup" next to the logo |

### B2. Lookup card
| ID | Item | Expected |
|---|---|---|
| B2.1 | Phone field | Label "Enter Wireless Number". Auto-formats to `(949) 875-8155` while typing. 10 digits max |
| B2.2 | Submit button | "Submit" with search icon. **Disabled** until 10 digits entered |
| B2.3 | Enter key | Pressing Enter submits |
| B2.4 | Clear button | "Clear". Empties the field and resets the whole page (customer, product, policy tick, history, cart) |
| B2.5 | Error: empty | "Wireless Number is required" |
| B2.6 | Error: invalid | "Wireless Number must be valid" |

### B3. State: Empty (page just opened)
| ID | Item | Expected |
|---|---|---|
| B3.1 | Main column | Only header card, lookup card and Cancel Order |
| B3.2 | Side column | Purchase Details shows "No Items in Cart" |
| B3.3 | Hidden | No Subscriber Details, Product Selection, Policy, or Show Payment History button |

### B4. State: Subscriber found
| ID | Item | Expected |
|---|---|---|
| B4.1 | Sections appear | Subscriber Details + Product Selection + Cancellation Policy + Show Payment History button |
| B4.2 | Collapsible | Subscriber Details and Product Selection are collapsible panels, open by default |

### B5. Subscriber Details panel (title "Subscriber Details")
| ID | Field | Rule |
|---|---|---|
| B5.1 | Phone Number | Always shown |
| B5.2 | Account Balance | Currency. **Hidden** if no value **or exactly $0** |
| B5.3 | Account Status | "Active" or "Inactive". Hidden if no value |
| B5.4 | Subscriber Plan Name | e.g. "12GB \| 1 Month - Regular Plan". Hidden if no value. Long names truncate |
| B5.5 | Subscriber Status | Text from backend. Hidden if no value |
| B5.6 | Next Month Renewal Status | Text from backend (e.g. "Paid"). Hidden if no value |
| B5.7 | Notices | Bulleted list. "No Notices" when empty |
| B5.8 | Notices: collapse | First 3 shown. Last visible line truncates when collapsed |
| B5.9 | Notices: toggle | "Show More" / "Show Less" button when there are **3 or more** notices |
| B5.10 | Variable layout | Looks right with only Phone + Notices (minimum) and with all 7 fields |
| B5.11 | No "N/A" | Missing fields are hidden, never shown blank or as "N/A" |
| B5.12 | Real-data default | With real test data (Account Balance and Account Status returned empty), the card shows 5 items: Phone, Plan Name, Subscriber Status, Renewal Status, Notices. The main mockup must look complete in this state, with no empty slot where the balance would be |
| B5.12a | Future balance version | A second version of the card **with** Account Balance (e.g. $12.50) and Account Status (Active) also exists, using the same layout. Balance and status can each appear without the other. The field must not be removed from the design just because today's data is empty |
| B5.13 | Exact labels | Labels match brief §11.1 exactly: Phone Number · Account Balance · Account Status · Subscriber Plan Name · Subscriber Status · Next Month Renewal Status · Notices (and Spanish equivalents). No renamed labels (e.g. "Plan", "Balance", "Renewal") |
| B5.14 | Values as sent | Plan name, Subscriber Status, Renewal Status and Notices show the backend text as-is (not translated, not reworded) |
| B5.15 | Real-data product | Only product seen: "Ultra Wallet $2.50-$100": range, min $2.50, max $100.00, fixed fee $1.00. Amount starts at $2.50, total $3.50 |

### B6. Product Selection panel (title "Product Selection")
| ID | Item | Expected |
|---|---|---|
| B6.1 | Dropdown | "Select Product". Lists products returned for this customer |
| B6.2 | No products | Dropdown opens with "No data available". No special message |
| B6.3 | Amount field | "Enter Amount" with `$` prefix. Appears only after a product is picked |
| B6.4 | Fixed-price product | Amount pre-filled with the price, **read-only**. No min/max text |
| B6.5 | Range product | Amount **editable**, starts at the minimum. Only numbers + up to 2 decimals |
| B6.6 | Min/Max helper | "Min amount $X" (left) and "Max amount $Y" (right), **range products only** |
| B6.7 | Amount error | "Value must be between {min} and {max}." with plain numbers, e.g. "between 3 and 100" |
| B6.8 | Invalid on blur | Invalid amount is cleared when the field loses focus; total becomes $0.00 |
| B6.9 | Product labels | Dropdown "Select Product"; amount "Enter Amount"; helpers "Min amount $X" / "Max amount $Y"; Purchase Details rows "Selected Product", "Payment", "Fee", "Total Payment" (see brief §11.1) |
| B6.10 | No "Other amount" | There is **no** "Other amount" option and **no** preset amount buttons |

### B7. Cancellation Policy card
| ID | Item | Expected |
|---|---|---|
| B7.1 | Header | "Must read out loud to the customer". Prominent (compliance) |
| B7.2 | Message | "All sales are final. No cancellation or refunds will be accepted after processing payment." |
| B7.3 | Checkbox | "Customer agrees and Accept the cancellation policy" |
| B7.4 | Gate | Nothing can be paid or submitted until ticked |

### B8. Bottom actions (main column, right-aligned)
| ID | Item | Expected |
|---|---|---|
| B8.1 | Show Payment History | Only after a successful lookup. Toggles to "Hide Payment History" |
| B8.2 | Cancel Order | Red. **Always visible** on this screen. Leaves Ultra Mobile, returns to portal home |

### B9. Payment History (when shown)
| ID | Item | Expected |
|---|---|---|
| B9.1 | Card title | "Payment History" |
| B9.2 | Columns | Date & Time EST · Brand · Product · Total Amount · RTPay Conf. ID · Action |
| B9.3 | Row action | Print icon. Reprints that receipt (English only) |
| B9.4 | Pagination | "Items per page" control |
| B9.5 | Empty | "No data available" |
| B9.6 | Language | Title, "Items per page" and "No data available" stay English even in Spanish; column headers translate |
| B9.7 | Position | Below the Policy card, above the bottom buttons |

### B10. Error and edge states
| ID | Item | Expected |
|---|---|---|
| B10.1 | Lookup failed | Red toast with backend message. No subscriber sections (if none were shown before) |
| B10.2 | Failed after a success | Previous customer's details **stay** on screen. Only Clear empties the page *(current behavior; team to decide whether to keep)* |
| B10.3 | New lookup without Clear | New subscriber details replace the old ones, but the previous product, amount and policy tick **stay** *(current behavior; team to decide whether to keep)* |

---

## C. Purchase Details card (side column, Screen 1)

### C1. Card states
| ID | State | Expected |
|---|---|---|
| C1.1 | Title | "Purchase Details" |
| C1.2 | No product | "No Items in Cart" |
| C1.3 | Summary rows | Selected Product · Payment · Fee · **Total Payment** |
| C1.4 | Fee row | Always shown on this screen, even when $0.00 |
| C1.5 | Fee source | Fixed fee from the product, or recalculated when the amount changes (variable-fee products) |
| C1.6 | Total | Payment + Fee. $0.00 if amount is invalid |
| C1.7 | Button before policy | Make Payment (or Submit order) **visible but disabled** |

### C2. Standard checkout (invoice checkout OFF)
| ID | Item | Expected |
|---|---|---|
| C2.1 | Reveal rule | Payment Method, Amount Received and Change due appear **only** when the policy is ticked **and** total > $0 |
| C2.2 | Payment Method | Dropdown "Payment Method" |
| C2.3 | Options: cash only | "Cash" only, when card terminals are OFF or the store has no terminals |
| C2.4 | Options: with cards | "Cash", "Debit Card", "Credit", when card terminals are ON and the store has terminals |
| C2.5 | No method chosen | Amount Received read-only, shows $0. No Change due, no Terminal |
| C2.6 | Cash | Amount Received **editable** (clerk types it). "Change due" shown, large |
| C2.7 | Debit / Credit | Amount Received auto = total, **read-only**. No Change due |
| C2.8 | Terminal dropdown | Appears for Debit/Credit only. **Required** *(label and options not confirmed)* |
| C2.9 | Amount Received errors | "Amount Received is required" · "Amount must be at least $26.00" · "Amount Received cannot exceed $2000" |
| C2.10 | Make Payment button | Green, "$" icon, "Make Payment" |
| C2.11 | Enabled when | Policy ticked **and** total > $0 **and** Amount Received ≥ total **and** (not card **or** terminal chosen) |
| C2.12 | Enter key | Enter in Amount Received opens the confirmation popup |

### C3. Invoice checkout (invoice checkout ON)
| ID | Item | Expected |
|---|---|---|
| C3.1 | Button | "Submit order" only |
| C3.2 | Hidden | No Payment Method, no Amount Received, no Change due, no Terminal, no Make Payment |
| C3.3 | Enabled when | Policy ticked **and** total > $0 |
| C3.4 | Result | Creates an invoice and leaves Ultra Mobile for the Invoice app. No Ultra confirmation screen |

### C4. Partner-portal entry
| ID | Item | Expected |
|---|---|---|
| C4.1 | Auto lookup | Subscriber looked up automatically on arrival |
| C4.2 | Phone field | **Stays empty**. Number shows only in Subscriber Details |
| C4.3 | Locked fields | Product dropdown and Amount **both disabled**, pre-filled |
| C4.4 | Locked looks intentional | Locked state reads as deliberate, not broken |
| C4.5 | Adjusted amount | Warning toast if amount was raised to min or lowered to max *(wording not confirmed)* |
| C4.6 | No product | Error toast "Product not found in eligible products" |
| C4.7 | Rest of flow | Policy tick + payment work as normal (C2 or C3) |

---

## D. Screen 3 – Payment confirmation popup

| ID | Item | Expected |
|---|---|---|
| D1 | Trigger | Opens over Screen 1 when Make Payment is clicked |
| D2 | Purpose | Last confirmation before money is taken |
| D3 | Cancel action | Closes popup; nothing is sent |
| D4 | Confirm action | Sends payment; shows "Performing Order Payment." |
| D5 | Security step | May include an extra step depending on store settings *(not confirmed)* |
| D6 | Success | Green toast "SUCCESS!! You have successfully made a payment." → Screen 2 |
| D7 | Failure | Red toast with reason; stays on Screen 1, can retry |
| D8 | Content | Title, text and button labels *(not confirmed; shared component)* |

---

## E. Screen 2 – Purchase Confirmation

| ID | Item | Expected |
|---|---|---|
| E1 | Title | "Purchase Confirmation" next to the logo |
| E2 | Subscriber Details | Same panel and rules as B5 |
| E3 | Confirmation panel title | "Purchase Confirmation" |
| E4 | Carrier Confirmation | Long ID, full width |
| E5 | Rt2 Confirmation | ID |
| E6 | Payment Amount | Total paid |
| E7 | New Payment | Left. Returns to an empty Subscriber Lookup |
| E8 | Print Receipt in Spanish | Right, print icon. Opens print dialog |
| E9 | Print Receipt in English | Right, print icon. Opens print dialog |
| E10 | Side card title | "Purchase Details" (read-only) |
| E11 | Side card rows | Selected Product · Plan Cost · Fee · **Total Payment** · Amount Received · **Change due** |
| E12 | Fee row | **Hidden** when $0 on this screen |
| E13 | Change due | Easy to read (always shown; $0.00 for card) |
| E14 | No Cancel Order | This screen has no Cancel Order button |
| E15 | Refresh / Back | If the page is reloaded, the clerk is sent back to the portal home (no design needed beyond awareness) |

---

## F. Screen 4 – Access Denied

| ID | Item | Expected |
|---|---|---|
| F1 | Icon | Large warning icon, dark red |
| F2 | Heading | "ACCESS DENIED" |
| F3 | Line 1 | "You do not have permissions to access this application." |
| F4 | Line 2 | "Please contact customer care at 1-866-236-7733 to request permission to the application" |
| F5 | Actions | None |

---

## G. Toast messages

| ID | Type | Text |
|---|---|---|
| G1 | Success | "SUCCESS!! You have successfully made a payment." |
| G2 | Error | Backend message (lookup / payment failures) |
| G3 | Error | "Product not found in eligible products" |
| G4 | Error | "Receipt Retrieval failed. Error: …" |
| G5 | Error | "Failed to fetch brand information" |
| G6 | Error | "Product Fee failed. Error: …" |
| G7 | Error | "error fetching language preference" / "Error fetching the user" |
| G8 | Warning | Partner amount adjusted to min/max *(wording not confirmed)* |

---

## H. Feature switches – design must show every variant

| ID | Variant | When | Expected |
|---|---|---|---|
| H1 | Standard checkout | Invoice checkout OFF | C2 + Screen 2 |
| H2 | Invoice checkout | Invoice checkout ON | C3, no Screen 2 |
| H3 | Cash only | Card terminals OFF or no terminals | C2.3 |
| H4 | Cash + cards | Card terminals ON and terminals exist | C2.4 + C2.8 |
| H5 | Partner entry | Arrived from partner portal | C4 |

---

## I. Things that must NOT be in the design

If the design contains any of these, mark ➕ **Extra**. They do not exist in the app.

| ID | Not in the app |
|---|---|
| I1 | "Other amount" option or preset amount buttons ($10 / $20 / …) |
| I2 | Payment methods other than Cash, Debit Card, Credit (no Visa/Mastercard/Check/Gift Card/Store Credit choices) |
| I3 | Paying with the customer's wallet/account balance |
| I4 | Editing customer or account details |
| I5 | Multi-line view (list of all lines on an account, per-line breakdown) |
| I6 | Activation, SIM/eSIM, device/IMEI, port-in, plan change, add-on or roaming screens |
| I7 | Plan cost / plan state shown in Subscriber Details |
| I7a | Customer name shown anywhere (the API sends `customerName`, but the app never displays it) |
| I7b | Anything based on product flags the app ignores: disclaimers, partial/over-payment options, ZIP code entry, activation, cancellable badge, carrier product code |
| I7c | Backend `message` field shown anywhere |
| I8 | Separate screens for "Domestic Top-up" vs "Activation" (both open the same Subscriber Lookup) |
| I9 | Customer sign-in or login screen inside Ultra Mobile |
| I10 | Spanish receipt reprint from Payment History (history reprints English only) |
| I11 | Saving or resuming an order after a page refresh |

---

## J. Deliverables check

| ID | Expected screen/state |
|---|---|
| J1 | Screen 1 – Empty |
| J2 | Screen 1 – Subscriber found, product picked, policy not ticked (real data: no balance) |
| J2a | Subscriber Details card – version with Account Balance + Account Status (future data) |
| J3 | Screen 1 – Ready to pay with Cash |
| J4 | Screen 1 – Ready to pay with Card + Terminal |
| J5 | Screen 1 – Invoice checkout |
| J6 | Screen 1 – Partner entry, locked product |
| J7 | Screen 1 – Payment History open |
| J8 | Screen 1 – Lookup error |
| J9 | Payment confirmation popup |
| J10 | Screen 2 – Purchase Confirmation |
| J11 | Screen 4 – Access Denied |
| J12 | Loading overlay + toast styles |
| J13 | Tablet (~900px) and narrow (~400px) for J3 and J10 |
| J14 | Spanish version of J3 |
