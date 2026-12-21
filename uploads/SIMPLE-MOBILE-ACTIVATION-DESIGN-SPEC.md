# Simple Mobile – New Line Activation: Design Spec

> **Scope decision:** the cart, invoice page, payment methods, payment confirmation pop-up, receipts and the SmartPay approval dialog follow the **shared design system used by all carriers**. They are described here only where Simple Mobile shows something of its own. Design work for Simple Mobile covers the entry cards, the 5-step activation wizard, and the Purchase Details side panel.

Design the **New Line Activation** flow for **Simple Mobile**, a prepaid carrier inside the **SPIFD retail portal** (RTPAY Connect). This spec describes every screen, state, condition and exact text of the flow as it works today. **Behaviour and data must stay the same; the visual design can be refreshed** to match the other QPAY carriers.

---

## 1. Product context

| | |
|---|---|
| **Who uses it** | A store clerk (dealer) at a phone store counter, with the customer in front of them |
| **What they do** | Activate one or more new Simple Mobile lines: pick or scan a phone, set up the customer's account, set the SIM and number, pick a plan, review, and send the order to checkout |
| **Device** | Desktop/laptop browser (primary). Must also work on tablet and narrow screens |
| **Languages** | English and Spanish (clerk's preference). Spanish is ~30% longer; leave room |
| **Already on screen** | The portal header (SPIFD logo, menu bar). **Do not redesign it**; design only the content area |

**One-sentence flow:** add a device → (create the customer's account) → set SIM, ZIP and number → pick a plan → review all lines → submit the order to checkout.

**Features inside the flow**

| Feature | What it means |
|---|---|
| **Multi-line** | Up to 5 lines in one order. After Review, "Add a Line" starts the steps again for the next line. |
| **Inventory or manual device** | Pick a phone from the store's stock, or type the IMEI of any phone |
| **BYOP** (Bring Your Own Phone) | The customer's own phone that Simple Mobile doesn't know yet. Needs a ZIP, a network check (Verizon and T-Mobile) and registration. |
| **SIM types** | Physical SIM, eSIM, or a dual-SIM phone where the clerk chooses |
| **Port-in** | Keep the customer's number from another carrier instead of a new number |
| **Hotspot** | Separate entry for mobile hotspot devices: single line, hotspot plans only |
| **SmartPay** | Lease/finance a store phone, chosen per line |

---

## 2. Screens to design

| # | Screen | When it shows |
|---|---|---|
| 0 | **Entry cards** (Simple Mobile landing page) | Opening Simple Mobile. Holds the New Line Activation card, the Hotspot Activation card and the Lookup Account card (Lookup is a separate service; not in this spec). |
| 1 | **Step 1 – Device Intake** | Always |
| 2 | **Step 2 – Account Setup** | Only for line 1 when the device has no Simple Mobile account yet (section 5) |
| 3 | **Step 3 – Device Setup** | Always |
| 4 | **Step 4 – Plan Selection** (+ Full Plan Details dialog) | Always |
| 5 | **Step 5 – Review & Accept** | Always |
| – | **Purchase Details** side panel | Next to every step |

After **Submit order** on Review, the clerk is taken to the shared **Invoice** page to take payment (shared design, not part of this work).

---

## 3. Layout

```text
┌────────────── MAIN COLUMN (~75%) ──────────────┐ ┌─ SIDE COLUMN (~25%) ─┐
│ Header: Simple Mobile logo | title + subtitle   │ │ PURCHASE DETAILS     │
│                     [SmartPay button] (flag)    │ │ (lines, prices,      │
│ Progress bar: 4 or 5 steps                      │ │  total, Submit)      │
│ Step card (current step)                        │ │                      │
│ ─────────────────────────────────────────────── │ │ Small SPIFD banner   │
│ Dealer support bar                              │ │                      │
└─────────────────────────────────────────────────┘ └──────────────────────┘
```

- **Header title:** "Simple Mobile — New Line Activation".
- **Header subtitle changes per step:**

| Step | Subtitle |
|---|---|
| 1 | "Line {n} of up to 5" |
| 2 | "Set up customer account" |
| 3 | "Configure device details" |
| 4 | "Choose plan and features" |
| 5 | "Review order and submit" |

- **SmartPay button** in the header's right side, only when the flag `SimpleMobileSmartPayIsEnabled` is on. It is the shared SmartPay lookup/approval button.
- **Progress bar** shows the visible steps only: 4 when Account Setup is skipped, 5 otherwise. Step names: Device Intake, Account Setup, Device Setup, Plan Selection, Review & Accept.
- **Every step card has the same footer:**
  - Primary action on the left (Next / Continue / Add a Line).
  - **Cancel** and **Back** on the right. Step 1 has Cancel only.
- **Dealer support bar** at the bottom: support phone, PIN and hours (static text).
- **Narrow screens:** stack the side panel below the step card. The total must stay easy to find.

**Step header (Steps 1–4):**
- Left: step title + **LINE {n}** chip, where n = the account's existing active lines + lines already in this order + 1.
- Right:
  - **Hotspot Device** chip (green, wifi icon): in Hotspot mode when the device is a hotspot device.
  - **SIM-type chip:** "eSIM" when the line is eSIM; "SIM" when a dual-SIM phone is set to physical; nothing otherwise.

---

## 4. Screen 0 – Entry cards

| Card | Content | Button | Shows when |
|---|---|---|---|
| **New Line Activation** · "SETUP DEVICE" | "Multi-line activation plans include 30 service days with unlimited talk, text, and Nationwide 5G." | **Start new Line** | Always |
| **Hotspot Activation** + "NEW" chip · "MOBILE HOTSPOT" | "Activate a compatible mobile hotspot device. Eligible IMEIs only — data-only plans with Nationwide 5G coverage." | **Start Hotspot Setup** | Flag `SimpleMobileHotsPotIsEnabled` on. When off, the remaining cards spread out to fill the row. |
| **Lookup Account** | Separate service | Submit | Always |

**Pending order state:** if the cart already holds an unsent Simple Mobile order:
- Show the warning "Please complete or clear the pending transaction in your cart before starting a new one."
- Disable all three buttons.
- Opening the activation URL directly also bounces back here.

---

## 5. When Account Setup (Step 2) shows

| Situation | Account Setup |
|---|---|
| Line 1, device already linked to a Simple Mobile account (device check says `VALID_ACCOUNT`, status `NEW`) | **Skipped**: 4 steps |
| Line 1, device has no account (`NO_ACCOUNT` or `DUMMY_ACCOUNT`) | **Shown** |
| Line 1, BYOP phone | **Shown** |
| Line 2 and later | **Skipped** (uses line 1's account) |
| Add a Line started from an existing customer's account page (Account Lookup service) | **Skipped** |

When the account is created (or found with CHECK INFO), Step 2 disappears from the progress bar and the wizard moves to Device Setup.

---

## 6. Screen 1 – Device Intake

**Title:** "Add a device" + LINE chip. **Subtitle:** "Scan from inventory or enter an IMEI manually."
**Primary button:** **"Now, Setup Account →"**. The label stays the same even when Account Setup will be skipped.

### 6.1 State A – Empty

Heading: "CHOOSE HOW TO ADD THE DEVICE", then two cards side by side.

| Left card: **Scan from inventory** · "ITEMS IN STOCK" | Right card: **Enter IMEI manually** · "BRANDED OR BYOP" |
|---|---|
| Label "SKU or description"; search field with placeholder "Type to search..." | Label "Device IMEI / ESN"; field with placeholder "15–18 digits" (digits only, max 18) |
| Hint "Matches show SKU + serial number." | Hint "We'll check if the device is branded or needs BYOP registration." |

Next is disabled.

### 6.2 State B – Inventory search

- Search starts after 3 characters.
- Each result row shows **{skuDesc}** with "SN: {serialNumber}" underneath.
- No results: "No devices found".

### 6.3 State C – Inventory device selected

- The two cards are replaced by an **INVENTORY DEVICE** card with a pencil (edit) button:

| Label | Value |
|---|---|
| Purchase Name | `skuDesc` |
| Serial Number / IMEI | `serialNumber` |
| Price | `cost` (e.g. $101.12) |

- The phone is **added to the cart immediately**, so it appears at once in Purchase Details.
- **Pencil:** removes the phone from the cart and returns to State A.

### 6.4 State D – IMEI typed (inline errors)

| Condition | Error under the cards |
|---|---|
| Not 15–18 digits | "ESN must be at least 15 digits long" |
| Already used on another line in this order | "This ESN / IMEI has already been added to the order." |

### 6.5 Next → device check

- **Loader:** "Loading... · Validating".
- The result decides what happens next:

| Result | What the clerk sees |
|---|---|
| Phone belongs to another brand (e.g. Straight Talk) | Toast: "This device is registered to another carrier and cannot be used for Simple Mobile." Stays on Step 1. |
| Line 2+: phone is on a different account than line 1 | Toast: "Device is associated with a different account. Please change the IMEI to one that has no existing account associated to it." |
| Phone already active | Toast: "This device is already active and cannot be re-activated." |
| Phone past due | Toast: "Device Past Due. Please use the reactivation flow. Phone number: {number}" |
| Old account link without a number | Fixed silently, then checked again. If that fails: toast "Unable to process device. Please try again." |
| Simple Mobile phone, ready (with or without account) | Moves to the next step |
| Phone not known to Simple Mobile | **BYOP** → State E (stays on Step 1) |

### 6.6 State E – BYOP needs a ZIP

Not shown in Hotspot mode.

- **Manual IMEI:**
  - Under the IMEI field, after a dashed separator: label "📍 ZIP code · required for BYOP check" and a 5-digit field.
  - Under the left card: info banner "BYOP: We need a bit more info to verify your device."
- **Inventory phone:** a ZIP box appears under the INVENTORY DEVICE card, with the same label.
- Next is disabled until the ZIP has 5 digits. Pressing Enter in the ZIP field = Next.
- **Next → network check on Verizon and T-Mobile.** Loader: "Looks like you're bringing your own device! Cool, let's get it registered." If the carrier answers "pending", the loader changes to "Validating · We are registering your device. Please wait..." (it can take ~30 seconds).

| Result | What the clerk sees |
|---|---|
| Not eligible on either network | Toast with the carrier's message, or "Device not eligible" |
| Timed out | Toast "Verification timed out. Please try again." |
| Eligible on one network | Goes to State G with that network |
| Eligible on both | State F |

### 6.7 State F – Choose a network (eligible on both)

- Info alert: "This device is compatible on more than one network. Please choose which network to activate on."
- Box with "Select network*" dropdown: **Verizon** / **T-Mobile**.
- After a choice, the dropdown stays and State G appears below it.

### 6.8 State G – Network known: ZIP · SIM · SIM type

- **Green alert** (closable): "Your device is compatible on the {Verizon / T-Mobile} network. **Please use an approved Simple Mobile - {network} network sim card.**" Not shown while the State F dropdown is on screen.
- **One box with three columns:**

| Zip | SIM | SIM type |
|---|---|---|
| Editable 5 digits. Changing it re-runs the network check. | Shown unless eSIM. 12–20 digits. Errors "SIM is required" / "SIM must be at least 12 digits". | See variants below |

**SIM type variants (design all four):**

| Phone + network | SIM type column | SIM column | What happens on Next |
|---|---|---|---|
| Physical SIM | Chip "Physical" | Shown | Register with the SIM |
| Dual SIM on **Verizon** | Two-option switch **Physical / eSIM** (default Physical) | Shown only for Physical | Register |
| Dual SIM on **T-Mobile** | Locked chip "🔒 Physical only · T-Mobile" | Shown | Register with the SIM |
| eSIM-only on **Verizon** | Chip "eSIM only" | Hidden | Registers **automatically** as soon as the network is known, then moves on without a click |

**State H – eSIM-only on T-Mobile:**
- Red alert: "eSIM is not available on the T-Mobile network. Please try a different device."
- The box is hidden and Next is disabled.

**Next → registration.**
- Loader "Registering Device...".
- Error toasts: "Registration Failed", or "Unable to retrieve eSIM information for this device. Please try again." (eSIM).
- On success → next step.

### 6.9 Hotspot / handset mismatch

| Situation | Red alert | Next |
|---|---|---|
| Hotspot mode, not a hotspot device | "This device is not a hotspot device. Please go back and choose New Line Activation, or enter a hotspot-eligible IMEI." | Disabled |
| Normal mode, hotspot device | "This is a hotspot device. Please go back and choose Hotspot Activation to continue." | Disabled |

---

## 7. Screen 2 – Account Setup

**Title:** "Account Information" + LINE chip + Hotspot chip (when applicable) + SIM-type chip.

**"COMPLETED BY" switch:** **Customer** ⟷ **Clerk** (default **Clerk**), with the hint "Who will be filling out the Account Information?"

### 7.1 State A – Clerk (default)

- **Left column:**
  - The switch.
  - Below it an info banner: "The PIN will be used to authenticate the customer, it cannot be: **four successive ascending or descending numbers, the same four numbers.**"
- **Right column box:**

| Field | Rules |
|---|---|
| Zip Code* | 5 digits |
| PIN* | 4 digits, hidden with an eye toggle, no paste/copy. Not 1234/4321-style sequences, not 1111-style repeats. |
| Confirm PIN* | Must match PIN |

- **"INFORMATION BELOW OPTIONAL"** expandable panel (open by default; + / − icon): First Name, Last Name, Street, Apt / Suite, City, State (dropdown of US states and territories).
- **Primary button:** **"Now, Setup Device →"**. Enabled when the form is valid.
  - Loader "Creating Account...".
  - Success → Account Setup leaves the progress bar and Device Setup opens.
  - Error → toast with the carrier's message, or "Account Creation Failed".

**Field errors:**

| Error |
|---|
| Zip Code is required / Zip Code must be 5 digits long |
| PIN is required / PIN must be 4 digits long / PIN must contain only numbers |
| PIN cannot be four successive ascending or descending numbers / PIN cannot be the same four numbers |
| Pin Confirm is required / Pin and Pin Confirm must be the same |

### 7.2 State B – Customer (send link)

- **Right column box:**
  - Text "Want the Customer to fill out information? Send form to Email?"
  - **Email Address*** and **Confirm Email***.
  - Errors: "Email is invalid", "Emails do not match", "Confirm Email is required".
- **Below a divider, right-aligned buttons:**

| Button | Enabled when | Result |
|---|---|---|
| **SEND LINK** | Both emails filled and valid | Loader "Sending Email..." → toast "Email sent successfully". The customer receives a link to create their Simple Mobile account. |
| **CHECK INFO** | After SEND LINK was clicked. Editing an email disables it again. | Checks whether the customer has finished signing up. **Found** → moves to Device Setup. **Not found yet** → today nothing visible happens (see Team to decide #1). |

Design both: Customer before SEND LINK, and after SEND LINK (CHECK INFO enabled).

---

## 8. Screen 3 – Device Setup

**Title:** "Device Setup" + LINE chip + SIM-type chip.

- **Top right:** "LANGUAGE PREFERENCE" with **EN / ES** pill switch (EN default).
- **Two columns.**

**Left column**

| Box | Shows when | Content |
|---|---|---|
| **PHONE NUMBER** | Not Hotspot | Hint "Activate with a new number or transfer an existing one." Switch **New Number ⟷ Port-In Number** |
| **SIM TYPE** | Dual-SIM phone | Hint "Use a physical SIM card or activate an eSIM." Switch **Physical ⟷ eSIM** |
| Info banner | Physical-SIM-only phone, not Hotspot | "This device is only eligible for a physical SIM." |

**Right column box**

| Field | State |
|---|---|
| ESN* | Always locked (from Step 1) |
| Zip* | 5 digits. Pre-filled from Account Setup or BYOP. **Locked for BYOP.** |
| SIM* | Hidden for eSIM. 12–20 digits. **Locked for BYOP** (from Step 1). Errors "SIM is required", "SIM must be at least 12 digits", "This SIM has already been added to the order." |

**BYOP lines only:** closable alert at the top of the step.

| Alert | Text |
|---|---|
| Green | "Device is eligible for BYOP. Please enter SIM." or "Device is eligible for BYOP (eSIM)." |
| Amber | "Transaction is pending for this device" |
| Red | "Device not eligible." (blocks Next) |

**Port-In section** (Port-In chosen; not Hotspot). Title "Port Information", one box with three groups. All fields are required.

| Group | Fields |
|---|---|
| **Account Info** | Account Number*; Number Transfer PIN* (max 10) |
| **Phone Details** | Phone Number* (formatted (XXX) XXX-XXXX; error "Wireless Number must be valid"); **Please choose carrier*** dropdown |
| **Account Address** | First Name*, Last Name*, Address*, City*, State* (dropdown), Zip* (5) |

- **Carrier list:** Select, Assurance Wireless, AT&T, BellSouth, Boost Mobile, ChitChat Mobile, Claro, Cox Communications, Frontier, Google Voice, Jolt Mobile, Leap Wireless, Lyca Mobile, Magic Jack, Page Plus, Qwest, Red Pocket, Sprint, TDS Metrocom, Telcel America, Ultra Mobile, US Cellular, Verizon, Vonage, Windstream, OTHER.
- **OTHER** shows an "Other Carrier*" text field.
- Address fields are pre-filled from the Account Setup optional info when available.
- **Port-in banner:** from this step on, a port-in line shows "Port-in requests can take up to 48 hours to complete" at the top of the step card.

**Primary button:** **"Now, Pick A Plan →"**. Enabled when:
- ZIP and ESN are valid.
- A SIM is entered (unless eSIM).
- A BYOP line is eligible.
- For port-in, all port fields are filled.

**States to design:**

| State | Content |
|---|---|
| a | New Number + physical SIM phone (info banner) |
| b | Dual SIM phone with the SIM TYPE switch on eSIM (SIM field hidden) |
| c | BYOP: green alert, Zip and SIM locked |
| d | Port-In section open |
| e | Hotspot: no Phone Number box, no banner |

---

## 9. Screen 4 – Plan Selection

**Title:** "Plan Selection" + LINE chip + Hotspot chip + SIM-type chip.

**Plans:** a horizontal slider of plan cards with arrows. The selected card is highlighted.
- Hotspot mode shows **hotspot plans only**.
- Normal mode shows **phone plans** (plus plans with no category).
- No plans: "No products available".

**Plan card**

| Area | Content |
|---|---|
| Title | "Plan Details" |
| Left | "Plan": **$50.00/**30 (price / plan length); under it the auto-pay text |
| Right | "Data": e.g. "Unlimited" |
| List | Short features, each with a green check and a trailing "*" |
| Link | "↗ Full Plan Details" |
| Bottom | "Talk": Unlimited · "Text": Unlimited |

**Full Plan Details dialog**
- **Top:** price | data.
- **"Plan" section:** Plan Name; Talk; Plan Rate; Data; Text.
- **Then:** the full feature list with green checks.
- **Buttons:** **Select This Plan** / **Pick Something Else**.

**Picking a plan prices the whole order immediately** (all lines together; multi-line discounts appear here).

| State | Shows |
|---|---|
| Pricing | Spinner + "Calculating total..." |
| Priced OK | **Continue →** enabled. Prices and discounts update in Purchase Details. |
| Pricing error from the carrier | Red text under the plans, e.g. "SIM is not compatible with this device. Please use a Simple Mobile SIM." or "Estimation failed." Continue disabled. |
| No answer | "Could not calculate estimate. Please try again." |

- **Continue:** adds the line to the order and opens Review.
- **Back:** clears the plan choice.

---

## 10. Screen 5 – Review & Accept

**Title:** "Items Purchased: {number of lines}" + Hotspot chip (Hotspot mode).

**One card per line:**

| Part | Inventory phone line | Line without an inventory phone |
|---|---|---|
| Top row | Phone name (`skuDesc`) + **LINE {i}** chip · 🗑 delete | "Bring Your Own Phone" (BYOP) + **LINE {i}** · **BYOP** chip · 🗑 |
| **DEVICE INFORMATION** | Serial / IMEI · SIM (or **eSIM** chip) · Zip · Cost *(tax incl.)* | ESN · SIM (or **eSIM** chip) · Zip |
| **PORT INFORMATION** (port lines) | Phone Number · Carrier | same |
| **RATE PLAN INFORMATION** | Plan Name · Plan Code · Plan Amount | same |
| **DISCOUNT** (if any) | 🏷 name · −$5.00 (green, italic) | same |

- **Delete** is disabled when only 1 line is left.
- Deleting a line re-prices the remaining lines.

**Footer**

| Button | Behaviour |
|---|---|
| **Add a Line** (left) | Hidden in Hotspot. Disabled at 5 lines (existing active lines + this order). Starts Step 1 for the next line. |
| **Cancel** · **Back** (right) | **Back** takes the last line back out of the order and opens its Plan Selection again |

Opening Review enables **Submit order** in Purchase Details.

**States to design:**

| State | Content |
|---|---|
| a | 1 inventory line |
| b | 3 lines: inventory phone + BYOP eSIM + port-in line with a discount |
| c | 5 lines (Add a Line disabled) |
| d | Hotspot single line |

---

## 11. Purchase Details side panel

**Title:** "PURCHASE DETAILS" · Sale Type: **SimpleMobile**. Empty: "No Items in Cart".

**One box per line.** It appears as soon as a phone is picked from inventory, or once a plan is picked.

```text
┌──────────────────────────────────────────┐
│ Samsung Devices  [LINE 1]       $101.12  │
│ SN: 100000012938212                      │
│ ──────────────────────────────────────── │
│ Simple Mobile (Activation) $50 Unlimited  $50.00
│ (New Value Prop) / 30 Days               │
│ 🏷 Multi-Line Discount           -$5.00  │
└──────────────────────────────────────────┘
TOTAL PAYMENT                       $146.12
[            Submit order               ]
```

- **Phone row:** inventory phones only (name, LINE chip, price, SN).
- **Plan name:** splits onto two rows before the last "( … )" part.
- **Line without an inventory phone:** shows only the plan row, with the LINE chip on it.
- **Total Payment** = phones + plans − discounts.

### 11.1 SmartPay (when the customer is approved through the header button)

Each line **with an inventory phone** gets a "Finance with SmartPay" **On / Off** switch at the top of its box, plus a shield icon.

| State | Look |
|---|---|
| On | Shield green, label in SmartPay colour |
| Off | Shield grey, label grey |
| On disabled | Phone price is more than the approval left. Tooltip "Approval limit reached — turn off another line to enable". |

- **Default:** lines are On while the approval covers them; the rest are Off.
- **At submit**, if the On phones exceed the approval: toast "SmartPay devices (${x}) exceed the approved amount (${y}). Remove a device from SmartPay and try again."
- BYOP and manual-IMEI lines never get the switch.

### 11.2 Submit

| Flag `UseInvoiceFlowForSimplemobileActivations` | Bottom of the panel |
|---|---|
| **On** (current) | **Submit order** button. Enabled only on Review when the total > 0. It creates the order "Simple Mobile Activation - {n} line(s)" in the cart and opens the shared Invoice page. |
| Off (legacy) | Shared payment form (Cash / Debit Card / Credit + terminal, Amount Received ≤ $2000, Change due, **$ MAKE PAYMENT** + confirmation pop-up), then a legacy confirmation page. **Legacy reference only; uses the shared design.** |

---

## 12. Cancel

Available on every step. It:
1. Removes this order's phones (and any unsent order) from the cart.
2. Clears the flow.
3. Returns to the entry cards.

---

## 13. Mode differences

| | New Line | Hotspot | Add a Line from an existing account |
|---|---|---|---|
| Entry | "Start new Line" card | "Start Hotspot Setup" card (flag) | "Start New Line" on the account page (Account Lookup) |
| Account Setup | Line 1 when no account | Line 1 when no account | Never |
| BYOP | Yes | **No** | Yes |
| Port-in | Yes | **No** | Yes |
| Plans | Phone plans | **Hotspot plans** | Phone plans |
| Add a Line on Review | Yes (up to 5) | **No** | Yes (counts the account's existing lines) |
| Hotspot Device chip | No | Yes | No |

---

## 14. Messages

| When | Type | Text (EN) | Spanish today |
|---|---|---|---|
| Phone of another brand | Toast | This device is registered to another carrier and cannot be used for Simple Mobile. | Yes |
| Phone already active | Toast | This device is already active and cannot be re-activated. | Missing |
| Phone past due | Toast | Device Past Due. Please use the reactivation flow. Phone number: {number} | Missing |
| Different account (line 2+) | Toast | Device is associated with a different account. Please change the IMEI to one that has no existing account associated to it. | Missing (fixed English) |
| Device processing failed | Toast | Unable to process device. Please try again. | Missing |
| BYOP not eligible | Toast | {carrier message} / Device not eligible | – |
| BYOP timed out | Toast | Verification timed out. Please try again. | Missing (fixed English) |
| Registration failed | Toast | Registration Failed / Unable to retrieve eSIM information for this device. Please try again. | Missing (fixed English) |
| Account created failed | Toast | {carrier message} / Account Creation Failed | Missing (fixed English) |
| Link sent | Toast (success) | Email sent successfully | Missing (fixed English) |
| SmartPay over approval | Toast | SmartPay devices (${x}) exceed the approved amount (${y}). Remove a device from SmartPay and try again. | Missing (fixed English) |
| Loaders | Overlay | Loading... · Validating / Looks like you're bringing your own device! Cool, let's get it registered. / We are registering your device. Please wait... / Registering Device... / Creating Account... / Sending Email... | Partly |

---

## 15. Sample data for mockups

### 15.1 Real test data (use for the main mockups)

| Item | Value |
|---|---|
| Inventory phone | **Samsung Devices** · SN **100000012938212** · **$101.12** |
| Device check result | Simple Mobile phone, status NEW, already has account **750939801**, physical SIM → **Account Setup skipped** (4 steps) |
| ZIP / SIM | 33178 / 89014103061006799913 |
| Plan | **Simple Mobile (Activation) $50 Unlimited (New Value Prop) / 30 Days** · Plan Code **SMRTRVZ0050** · $50.00 / 30 Days |
| Order sent to checkout | "Simple Mobile Activation - 1 line(s)" + the Samsung phone |
| Real 2-line pricing (another test) | 2 lines of plan 205102 at $25.00 each, no discounts, total $50.00 |

### 15.2 Illustrative (shape from test files; values made up)

| Case | Use it to show |
|---|---|
| BYOP phone, eligible on both networks, dual SIM | State F → G with the Physical/eSIM switch |
| BYOP eSIM-only on Verizon | Auto-registration, eSIM chip everywhere |
| BYOP eSIM-only on T-Mobile | State H blocked |
| Plans: $25 "3GB", $40 "15GB", $50 "Unlimited" | Plan slider |
| Multi-line discount "Multi-Line Discount" −$5.00 per line | Review and side panel discounts |
| Port-in line, carrier AT&T | Port sections and 48-hour banner |

### 15.3 API data → screen

**Inventory search result**

| Field | Shown as |
|---|---|
| `skuDesc` | Result title, Purchase Name, phone name in Review and the side panel |
| `serialNumber` | "SN: …", Serial Number / IMEI |
| `cost` | Price, Cost (tax incl.), side panel phone price |
| `carrierSKUTypeID` | Not shown (only type 1, serialized phones, are listed) |
| `skuCode`, `inventoryID`, `carrierSKUID`, `createDate`, `availableQuantity` | **Not shown** |

**Device check**

| Field | Shown as |
|---|---|
| Result (account / status / brand / not found) | Messages and next step (section 6.5) |
| Device type (`DUAL`, `MOBILE_BROADBAND`) | SIM TYPE switch / Hotspot chip and mismatch alerts |
| SIM required = false | eSIM chip, no SIM field |
| `make`, `model`, `generation`, `technology`, `partNumber`, `mobileHotspot`, `plan`, account ID | **Not shown anywhere** |

**BYOP network check**

| Field | Shown as |
|---|---|
| Eligible / not / pending | States E–H, toasts, loader |
| Device capability (PSIM / ESIM / DUAL) | SIM type column variants |
| Carrier message | Toast / Step 3 alert text |

**Plan catalog**

| Field | Shown as |
|---|---|
| `name` | Plan Name (dialog, Review), side panel plan row |
| `amount` | Card price, Plan Rate, Plan Amount (Review) |
| `planLenght` | After the price "/30" |
| `data`, `talk`, `text` | Card and dialog |
| `autoPay` | Small text under the price |
| `abbreviatedDescription[]` | Card feature list (with "*") |
| `fullDescription[]` | Dialog feature list |
| `carrierProductCode` | Plan Code (Review) |
| `deviceCategory` | Which plans show (HANDSET / HOTSPOT) |
| `productCode`, `id`, `hotspot`, `fee`, `disclaimer`, `isAddon` | **Not shown** |

**Order pricing (after each plan pick)**

| Field | Shown as |
|---|---|
| Per-line plan price | Side panel plan price |
| Per-line discounts (name, value) | Discount rows (Review and side panel) |
| Total | Enables Continue (the number itself isn't shown on Step 4) |
| Error message | Red text on Step 4 |

---

## 16. Visual baseline (current Simple Mobile theme)

| Token | Value | Used for |
|---|---|---|
| Primary blue | `#3e64ff` (darker `#2a4cd9`) | Buttons, LINE chips, step card top strip, New Line card |
| Hotspot green | `#22c55e` (darker `#16a34a`) | Hotspot card, Hotspot Device chip, success |
| Lookup teal | `#14b8a6` | Lookup card, "Scan from inventory" card |
| Slate | `#64748b` | Secondary text, BYOP chip |
| Info tonal | `#e8efff` / border `#d4deff` | Info banners |
| Warning / Error | `#f59e0b` / `#ef4444` | Amber / red alerts |
| Page background | `#e6ecfa` | Behind white cards |
| Purchase Details | Green top border | Side panel card |

- **Logo:** from the brand data (Simple Mobile logo); the team will supply the file.
- **Components:** Vuetify 3. Cards rounded ~12px, flat buttons, outlined fields, tonal alerts, Font Awesome icons.
- **Formats:** currency always 2 decimals ($101.12); phone numbers (XXX) XXX-XXXX.

---

## 17. Must-keep rules (do not change)

1. **Step order:** Device Intake → Account Setup → Device Setup → Plan Selection → Review & Accept. Account Setup only when section 5 says so.
2. **Line limits:** "Line {n} of up to 5" and the 5-line limit, counting the account's existing lines.
3. **Inventory phone:** it joins the cart (and the side panel) the moment it's picked; removing it in Step 1 removes it from the cart.
4. **BYOP:** ZIP first, then check both networks. The clerk chooses only when both are eligible. T-Mobile blocks eSIM-only phones and forces dual-SIM phones to physical.
5. **Account PIN rules** (4 digits, no sequence, no repeats) and the two-mode Clerk / Customer account setup.
6. **Device Setup lock rules:** ESN is always locked; ZIP and SIM are locked for BYOP.
7. **Port-in:** all port fields required; the 48-hour message shows on port-in lines.
8. **Pricing:** every plan pick re-prices all lines. Continue only after pricing succeeds.
9. **Duplicates:** the same IMEI or SIM can't be used twice in one order.
10. **Side panel:** Purchase Details and its total are always visible. Submit is only possible from Review.
11. **SmartPay:** per line, only for inventory phones, never above the approval.
12. **Hotspot:** single line, hotspot plans, no port-in, no BYOP.
13. **Cancel:** available on every step and cleans the cart.
14. **Hidden fields:** fields marked "Not shown" in 15.3 must not appear.

---

## 18. Team to decide (design questions)

1. **CHECK INFO "not found":** today nothing happens. Texts already exist and are unused: "Account successfully verified!" and "Account not found yet. Please wait for the customer to complete registration." Recommend showing them.
2. **Two plan prices:** Review "Plan Amount" shows the catalog price, while the side panel and the order use the price from order pricing. They can differ: in the real test the plan shows $50.00 but the order was charged $25.00. Pick which one the design shows.
3. **Language Preference (EN/ES)** on Device Setup is collected but not used by anything. Keep or drop.
4. **Step 1 button** reads "Now, Setup Account" even when Account Setup will be skipped.
5. **Hotspot header** still says "New Line Activation".
6. **After choosing a network (State F):** the dropdown stays and the green "compatible" message never shows. Decide whether the message should appear after the choice.
7. **Missing Spanish:** about 40 activation texts are English-only today. Main ones: the whole Completed By / Customer area (Customer, Clerk, Completed By, SEND LINK, CHECK INFO, Information Below Optional), PIN banner and PIN errors, "Now, Setup Account", "Phone Details", "Account Address", "Please choose carrier", "Other Carrier", "Rate Plan Information", "Plan Code", "Plan Amount", "Discount", ESN/SIM duplicate errors, and the active / past-due / processing-error toasts. Also untranslated: the step names and the fixed English texts in sections 6.3, 10 and 14.

---

## 19. Deliverables

1. **Screen 0:** with and without the Hotspot card, plus the pending-order warning.
2. **Step 1:**
   - States A (empty), B (search), C (inventory selected), D (IMEI error).
   - E (BYOP ZIP, manual and inventory versions), F (choose network).
   - G in all four SIM-type variants, H (T-Mobile eSIM blocked).
   - Hotspot and handset mismatch alerts.
3. **Step 2:** Clerk (optional panel open), Customer before SEND LINK, Customer after SEND LINK.
4. **Step 3:** states a–e from section 8.
5. **Step 4:** plan slider (selected + pricing), priced OK, pricing error, Full Plan Details dialog, Hotspot plans.
6. **Step 5:** states a–d from section 10.
7. **Purchase Details:**
   - Empty; phone only; phone + plan.
   - Multi-line with discounts.
   - SmartPay On / Off / On-disabled.
   - Submit enabled.
8. **Toasts and loaders.**
9. **Sizes:** desktop (1440px) for all; tablet (~900px) and narrow (~400px) for Step 1 State G and Step 5 state b.
10. **Spanish:** one Spanish version of Step 1 State G and Step 3 state d, to check text length.

**Spanish reference:**

| English | Spanish |
|---|---|
| New Line Activation | Activación de nueva línea |
| Hotspot Activation | Activación de Hotspot |
| Add a device | Agregar un dispositivo |
| Scan from inventory | Buscar en inventario |
| Enter IMEI manually | Ingresar IMEI manualmente |
| Select network | Seleccionar red |
| SIM type | Tipo de SIM |
| Account Information | Información de la Cuenta |
| Now, Setup Device | Ahora, Configurar Dispositivo |
| Device Setup | Información del Dispositivo |
| New Number / Port-In Number | Número Nuevo / Portar Número |
| Physical | Físico |
| Port Information | Información de Portabilidad |
| Number Transfer PIN | PIN de Transferencia de Número |
| Now, Pick A Plan | Ahora, Elegir un Plan |
| Plan Selection | Selección de Plan |
| Review & Accept | Revisar y Aceptar |
| Add a Line | Agregar una línea |
| Purchase Details | Detalles de la Compra |
| Total Payment | Total |
| Submit order | Enviar pedido |
| Hotspot Device | Dispositivo Hotspot |
| Line | Línea |
