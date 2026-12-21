# GenMobile – Claude Design Brief

Add **GenMobile** as a carrier in the QPAY POS prototype.
Build **one service per session**: give Claude **Part 1 + one service from Part 2**.

**Principles**
1. **Consistency**: same screens, components and patterns as AT&T / Cricket.
2. **Nothing missing**: every GenMobile feature is included, even if other carriers don't have it.
3. **Right place**: each feature lives only in the service it belongs to.
4. **Payment is central**: paid services end with **Add to cart**. Payment, receipt, confirmation, eSIM QR and pending orders are handled by the existing cart / checkout, the same as for other carriers. Do not build them here.

---

# Part 1 – Common (give with every service)

## 1.1 Services

| Hub tile | Hint | Pattern to follow | Paid? |
|---|---|---|---|
| New Activation | F2 | AT&T Activation | Add to cart |
| Quick Pay | F3 | Cricket Quick Pay | Add to cart |
| Account Lookup | F4 | Cricket Account Lookup | – |
| SIM Swap | F5 | New (GenMobile only) | No cart |
| Change Plan | F6 | Cricket Change Plan | Add to cart |
| Add-ons | F7 | Cricket Add-ons (simplified) | Add to cart |
| Number Change | F8 | New (GenMobile only) | No cart |

- **New Activation** tile: only when the dealer has GenMobile activation enabled. Add a Tweak, default on.
- **Add-ons** tile: only when add-on products exist.

## 1.2 Design rules

- Follow `QPAY Design System.html` and the project CLAUDE.md.
- Reuse existing components: `FlowHead` + `StepIndicator`, `FlowCard`, `FlowSection`, `FlowFooter`, `BtnPrimary`, `BtnGhost`, `ALNeg`, `Seg`, `FieldInput`, `SerialField`, `Disclosure`, `PlanCardDetailed`, `PlanDetailsDrawer`, `ReviewCard`, `PhoneEntryField` + keypad, `SPRow`, toasts and inline alert boxes.
- Footer layout: `[← Back] … [secondary] [Primary]`. The header back arrow goes home; the carrier chip goes to the Carrier Hub.
- Primary buttons stay **disabled** until the step is valid. Field errors show under the field.
- Show a loader ("…Please Wait") during every check or lookup.
- Use English and Spanish text, and support light and dark themes.
- Add Tweak switches so every result in this brief can be shown in the demo.

## 1.3 Carrier setup (first session only)

- Add GenMobile to `CARRIERS` with the logo `genmobile-logo.png`.
- Plans (`PLANS.genmobile`). All plans: Talk and Text **Unlimited**, 30 days, card shows "/ 30 Days".

| Plan | Code | Price | Data | Features |
|---|---|---|---|---|
| $10 2GB Unl Talk-Text | 41 | $10 | 2 GB | 2GB high-speed data · Unlimited nationwide talk & global text · Mobile hotspot included · Powered by America's largest 5G networks |
| $20 8GB Unl Talk-Text | 109 | $20 | 8 GB | 8GB high-speed data · Unlimited talk & global text · Up to 5GB hotspot · Unlimited calling to 100+ int'l destinations |
| $30 15GB Unl Talk-Text | 110 | $30 | 15 GB | 15GB high-speed data · … · Up to 10GB hotspot · 100+ int'l destinations |
| $40 25GB Unl Talk-Text | 111 | $40 | 25 GB | 25GB high-speed data · … · Up to 10GB hotspot · 100+ int'l destinations |
| $50 Unl Data, Talk-Text | 112 | $50 | Unlimited | Unlimited data, talk & global text · 45GB high-speed then reduced · Up to 10GB hotspot · 100+ int'l destinations |
| $60 Unlimited | 113 | $60 | 20 GB | Unlimited talk & text · 100+ destinations · Unlimited global text · Up to 20GB hotspot |

- **Add-ons**: 2 placeholder items: `[Add-on name]`, price, description, disclaimer.
- **Demo customer**:

| Field | Value |
|---|---|
| Phone | (786) 271-7067 |
| Name | UNKNOWN UNKNOWN |
| Customer ID | 16171 |
| SIM | 8901240177188301110 |
| IMEI | [IMEI] |
| Current plan | code 109 ($20 8GB) |
| Account PIN | 1111 |
| Plan expiration | [date] |
| Advance months | 0 |
| Data balance | 0 |
| Port status | Account number required or incorrect |

## 1.4 Pay ahead (shared by Activation, Quick Pay, Change Plan)

GenMobile-only feature.
- Field: "PAY AHEAD INSTEAD?" / "Choose how many months:", options **1, 3, 6, 12**. Default 1.
- **Price**:
  - If a discount exists for that month count and plan, use the discount price.
  - Otherwise, use plan price × months.
- **Name**: add " (3 Months)" etc. when the count is more than 1.
- Recalculate whenever the plan or the month count changes.

## 1.5 Verify (shared by Account Lookup, Change Plan, Add-ons, SIM Swap, Number Change)

GenMobile verifies with the customer's **Account PIN**. It has no ID check and no SMS one-time PIN, so build only this.

- Step name **VERIFY**. Lock card: "Please enter the account PIN to access additional features."
- PIN field (masked), required ("PIN is required"). **Validate PIN** button; Enter also validates.
- Wrong PIN: error toast "Invalid PIN, please try again".
- Footer row: "Forgot your password? | Resend password reset link." with a **Send Link** button.
  - Success toast: "SUCCESS! You have successfully sent the password link".
  - Error toast: "We are having a problem sending the link".
- A correct PIN unlocks the account for **15 minutes** (Cricket session pattern). Inside that time, VERIFY is skipped and a note says so. After 15 minutes the PIN is asked again.

## 1.6 Do not build

- Payment form, receipt printing, confirmation pages, eSIM QR screen, Pending Orders handling: all central.
- GenMobile's old landing page, its own header, and promo banners.
- Copies of current GenMobile bugs:
  - Make Payment available before PIN check.
  - Disclaimer staying ticked after changing plan.
  - Port form staying open after switching to eSIM when not allowed.
  - Back not clearing the Terms tick.
  - Number change not refreshing the account.

---

# Part 2 – Services

## 2.1 New Activation

**Stepper**: `CARRIER · DEVICE · NUMBER · PLAN · ACCOUNT · REVIEW`

**DEVICE**

1. **IMEI**: 15 digits, from stock or typed. Show a "Validate IMEI ↗" link to the GenMobile BYOD page.
2. **Service ZIP**: 5 digits.
3. **Check device** (button). Results:

| Result | What shows |
|---|---|
| Compatible, eSIM + physical | SIM type toggle **eSIM / Physical** (default eSIM) |
| eSIM only / physical only | That type, no toggle |
| Not compatible | Error: "This device is not compatible with eSIM or physical SIM activation." |
| Blacklisted | Blocking dialog "IMEI Blacklisted" – "The device IMEI you have entered is blacklisted. Please enter a different IMEI in order to proceed" – button **Re-enter IMEI**, which clears the IMEI |
| Carrier locked / unknown | Warning dialog "Carrier Locked" – "…may be carrier locked. Proceed with caution" – **Cancel** / **Proceed** |
| Check failed | Error toast "We are having a problem: …" |

4. After a successful check:
   - **Physical**: SIM number, 19–20 digits ("Do not include "F" at the end"). Validated on Continue:
     - Invalid: error "SIM is Invalid".
     - T-Mobile SIM: error "Invalid SIM; Use an alternate SIM", and the SIM field clears.
   - **eSIM**: **Network** select. Only show the networks the device supports: **ROSE, SKY, ORANGE**. Required.
5. Changing the IMEI or ZIP resets the check.

**NUMBER**

- **New number / Port-in** toggle.
  - For eSIM, show it only if the Tweak "eSIM port-in allowed" is on (default on). Otherwise use New number.
- **Port-in fields** (all required): Phone number (10 digits), First name, Last name, Account number, PIN, Address.
- Switching back to New number clears these fields.

**PLAN**

- Header chip shows **eSIM** or **SIM**.
- **Pay ahead** (1.4) and the plan cards. **More…** opens the details drawer: rate, plan code, talk, text, full features.
- Once a plan is chosen, show the **disclaimer to read aloud**: "$X | Plan Disclaimer. Must Read Out Loud." followed by the GenMobile plan disclaimer text and a link to genmobile.com terms.
  - Tick: "I have read the above information to the customer."
  - Changing the plan or the months clears the tick.
- Continue needs a plan **and** the tick.

**ACCOUNT** (GenMobile does not collect name, email or phone)

| Field | Rules |
|---|---|
| City | Required; only letters and spaces can be typed |
| State | Required; select |
| 6-digit PIN | Required; 6 digits; not all the same (111111); not sequential (123456, 654321, wrap-around) |
| Confirm PIN | Required; must match |

Show a live PIN rules checklist.

**REVIEW**

- Cards:
  - **Location**: city, state.
  - **Port info**: only for port-in.
  - **Device**: eSIM + network, or SIM number; IMEI; ZIP.
  - **Plan**: name with months, price.
- Tick: "I have read the following information to the customer."
- **Add to cart · $X**. Back clears the tick.
- **Cart**:
  - Plan line, priced.
  - Info rows: SIM/eSIM + network, IMEI, ZIP, Number (new / port-in), Location.
  - Never show PINs.

## 2.2 Quick Pay (pay current plan)

**Stepper**: `CARRIER · PHONE · PAY`. No PIN, same as other carriers' Quick Pay.

**PHONE**

- Enter the phone number twice, with keypad.
  - Mismatch: "Numbers don't match".
  - Not found: "Account not found".
- **Matched account card**: name, number, current plan + price, plan expiration date, data balance, port status (only if any).

**PAY**

- The current plan is shown, with **Pay ahead** (1.4).
- If the current plan is no longer offered: "The customer plan is no longer offered." with a button **Go to Change Plan**.
- Read aloud: "MUST BE READ ALOUD TO THE CUSTOMER! All sales are final. No cancellations or refunds will be accepted once the payment is processed."
  - Tick: "I have read the following information to the customer. The customer agrees."
- **Add to cart · $X**.
- **Cart**: "GenMobile Service Payment · phone · plan".

## 2.3 Account Lookup

**Stepper**: `CARRIER · LOOKUP · VERIFY · ACCOUNT`

**LOOKUP**

- Phone number + keypad.
- Results:
  - Found: "Matched line" card with number, status, port status, and "details hidden until verified".
  - Not found: "Account not found" / "Unable to find the customer".
- **Begin verification**.

**VERIFY**: see 1.5.

**ACCOUNT**

- **Header**: account owner, number, today's date, port status. Long port status is truncated with a tooltip.
- **Account Information**: Phone Number, Name, SIM Number, IMEI Number, Port Status (only if any).
- **Plan Information**:

| Label | Value |
|---|---|
| Pricing | $X |
| Plan Name | name |
| Data Details | data balance, or "N/A" |
| Talk Time | Unlimited |
| Current Plan Expiration Date | MM/DD/YYYY or "N/A" |
| Number of Advance Months (Stacked Plans) | 0+ |
| Last Plan Expiration Date (Stacked Plans) | date or "N/A" |
| Additional Details | feature list |

- If the plan is no longer offered, the card shows "The customer plan is no longer offered."
- Partial failures:
  - Balance fails: toast "We are having trouble obtaining the customer's data balance", and Data shows N/A.
  - Plans fail: toast "We are having trouble retrieving the available products".
  - Port status fails: hide the field silently.
- **Actions**:
  - **Manage account ▾**: Change Plan, Add-ons (only if any), SIM Swap, Number Change. Each opens that service for this phone, already verified.
  - Primary **Refill current plan**: opens Quick Pay PAY for this phone.

## 2.4 Change Plan

**Stepper**: `CARRIER · LOOKUP · VERIFY · CHANGE · CONFIRM · TERMS`. Starts at CHANGE when opened from Account Lookup.

**CHANGE**

- Account strip: phone, customer ID, current plan code, SIM.
- **Pay ahead** (1.4) and the plans. The current plan is pre-selected with a "Current plan" badge.
- No selection: "Please select a plan".
- **No, keep current plan**: goes back.

**CONFIRM** ("Plan Comparison")

| Case | What shows |
|---|---|
| Same plan selected | Info: "NO PLAN CHANGE – You have chosen not to change your plan." |
| Different plan | Current Plan **VS** New Selected Plan |
| Different plan, current plan is **not** 63 / 64 / 119 / 144 | Also: "Effective date of change:" **Next Billing** (default) / **Immediately**, with the note "*Please note – any remaining balance and/or remaining days in your current plan will be lost." |

- **Immediately** asks for the **Account PIN again** in a dialog. **Confirm Change** stays disabled until the PIN is correct.
- After the PIN is correct, show the alert: "PLAN CHANGE will occur IMMEDIATELY once PAYMENT is made."
- Switching back to Next Billing clears the PIN and the alert.

**TERMS**

- Summary: current plan → new plan, effective date, due today = new plan price.
- Same read-aloud and tick as Quick Pay. Back clears the tick.
- **Add change to cart · $X**.
- **Cart**: "GenMobile Change Plan · phone · new plan · Next Billing / Immediately".

## 2.5 Add-ons

**Stepper**: `CARRIER · LOOKUP · VERIFY · ADD-ON · TERMS`. Starts at ADD-ON when opened from Account Lookup.

Simplified from Cricket. Do **not** include: monthly/one-time switch, filters, quantity, current add-ons, removal.

**ADD-ON**

- Loading text: "Getting Available Addons".
- List of add-ons with name, price, description and a details drawer (with disclaimer).
- **Single select**, none pre-selected. **Next** is disabled until one is chosen.
- Load failure: error toast; the list shows empty.

**TERMS**

- "Add on Info": product, cost.
- Same read-aloud and tick as Quick Pay. Back clears the tick.
- **Add add-on to cart · $X**.

## 2.6 SIM Swap (GenMobile only – no cart)

**Stepper**: `CARRIER · LOOKUP · VERIFY · SIM SWAP · DONE`. Starts at SIM SWAP when opened from Account Lookup.

**SIM SWAP**

- Title: "Transfer the customer's phone number to a new SIM card."
- Info: "Please complete the form below. After successful completion, place the replacement SIM into the back of the customer's phone and power it on. The customer's existing number will be transferred to the new SIM."
- Show the current SIM read-only.
- Fields:
  - **PIN**: 4 or 6 digits, masked.
  - **New SIM number**: 19–20 digits; scan or pick from stock.
- **Activate SIM** (disabled until valid) and **Cancel**.
- Results:

| Result | What shows |
|---|---|
| Wrong PIN | Toast "Invalid Password/PIN." No swap |
| Success | Toast "SIM change successful!" Goes to DONE; the account shows the new SIM |
| Error with message | Error toast with the message |
| Error without message | Orange banner: "Oh no! Something must have happened while trying to communicate with GenMobile. Please click "Activate SIM" to try again." |

- Loader text: "SIM Change in Progress".

**DONE**: old SIM → new SIM. Buttons **Back to account** and **Done**.

## 2.7 Number Change (GenMobile only – no cart)

**Stepper**: `CARRIER · LOOKUP · VERIFY · NUMBER CHANGE · DONE`. Starts at NUMBER CHANGE when opened from Account Lookup.

**NUMBER CHANGE**

- Title: "Change Device Phone Number".
- Info: "Please complete the form to change the customer's phone number. The customer's current phone number will be replaced with the new number."
- Show the current number read-only.
- Fields:
  - **PIN**: 4 or 6 digits.
  - **ZIP code**: 5 digits.
- Two states:
  1. **Continue**: checks the PIN. Wrong PIN shows the toast "Invalid Password/PIN."
  2. **Confirm**: fields are locked; a summary shows the current number and the ZIP. Buttons **Confirm** (green), **Edit** and **Cancel**.
- Results:

| Result | What shows |
|---|---|
| New number assigned | Toast "Phone Number Change Successful!" Goes to DONE with old → new number. The whole account is refreshed for the new number |
| No number yet | DONE in pending state: "Number change submitted – it will complete shortly." with a link to Orders |
| Error | Error toast + orange banner "Oh no! Something went wrong while trying to communicate with GenMobile. Please click "Continue" to try again." Goes back to state 1 |

- Loader text: "Phone Number Change In Progress".

**DONE**: buttons **Back to account** (shows the new number) and **Done**.

---

# Part 3 – Check before finishing a service

- [ ] Same look and patterns as AT&T / Cricket.
- [ ] Every field rule and message from this brief is in place.
- [ ] Every result in the tables can be shown via a demo value or Tweak.
- [ ] Paid services end with Add to cart; SIM Swap and Number Change don't use the cart.
- [ ] No payment, receipt or confirmation screens.
- [ ] English + Spanish, light + dark.
