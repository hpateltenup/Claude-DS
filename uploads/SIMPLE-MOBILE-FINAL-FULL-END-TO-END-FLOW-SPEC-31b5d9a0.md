# Simple Mobile — Final Full End-to-End Flow Spec (QPAY POS, all services)

> **Source legacy app:** `RTPAY.Connect/SimpleMobile/` (Vue 3 + Vuetify 3 + Pinia). Only runtime-reachable code was used.
> **Modules in scope:**
> - `src/modules/activation/` — New Line Activation, Hotspot Activation, Add a Line
> - `src/modules/servicepayment/` — Account Lookup, Verify, Make Payment, Change Plan, SIM Swap, Number Change, Device Upgrade, Reactivation
> - every `src/core/` file those modules reach at runtime
>
> **Path aliases:** `AV/` = `src/modules/activation/`, `SP/` = `src/modules/servicepayment/`, `CORE/` = `src/core/`. **Copy** comes from `src/locales/en.json`.
>
> **Out of scope:** tests, backend, `rtpay-ui-components` internals, and the shared cart / Invoice / payment apps.
>
> **Open points:** every unconfirmed item is listed in **`queries.txt`** (same folder), numbered Q1–Q32. Where this spec says "(Q n)", it uses the current recommendation until the team answers.
>
> **Related files:**
> - Replaces `SIMPLE-MOBILE-ACTIVATION-DESIGN-SPEC.md` (the earlier activation brief).
> - Developer reference: `SIMPLE-MOBILE-ACTIVATION-SPEC.md`.

---

## 0. Read first — consistency and updating the existing design

1. **Stay consistent with the other carriers already in QPAY POS.** Use the same carrier hub, flow head, step list, numbered cards, plan card and drawer, review cards, toasts, Tweaks cog and common cart as ATT, Tracfone, Cricket and GenMobile.
   - Reuse an existing pattern wherever it fits.
   - **Do not drop Simple Mobile behaviour or data to fit another carrier's component.** Where Simple Mobile has something the others don't, add it in the same visual language. Section 1 lists these.
2. **A Simple Mobile activation design was already started** from the earlier brief (`SIMPLE-MOBILE-ACTIVATION-DESIGN-SPEC.md`). **Update that design to match this spec; do not start over.** Keep what already matches, and change what is listed below.

**Changes to the earlier activation design**

| Earlier brief | This spec |
|---|---|
| 5 steps starting at Device Intake | **CARRIER** step first. Then Device Intake → Account Setup *(conditional)* → Device Setup → Plan → Review |
| Right-hand **Purchase Details** side panel on every step | Removed. Its content (lines, prices, discounts, SmartPay switches, total) moves into the **Review** step |
| "Submit order" → Invoice page | **`Add to cart · <total>`** → common cart; the dealer returns to POS home |
| Direct cash/card payment form (flag off) | Not built. Payment always happens in the common cart (same for all carriers) |
| Two side-by-side cards: "Scan from inventory" / "Enter IMEI manually" | **One** inventory lookup field (stock search or typed IMEI), ATT style |
| Stock phone added to the cart the moment it is picked | Added at `Add to cart`, with the rest of the order |
| Header subtitle changes per step | Fixed flow-head title and description. Step 1 info "Line n of up to 5" becomes a line chip **"Line n / 5"** on every card |
| SmartPay button in the header | QPAY POS **SmartPay bar** under the flow head; per-line On/Off on Review |
| Dealer support bar at the bottom | Dropped (Q1). The number still shows where needed (§M3 locked state, BR1 brand error) |
| Review = list of line cards | Cricket **"Lines Information (n/5)"** collapsible cards + price box + **Add Additional Line** dialog |
| Legacy colors / Vuetify theme | QPAY POS tokens; logo only |

Everything else in the earlier brief (fields, messages, rules, BYOP logic, account setup modes, port-in, hotspot rules) still applies and is repeated below.

---

## 1. Carrier Identity

| Item | Value |
|---|---|
| **Carrier name** | Simple Mobile (legacy sale-type label "SimpleMobile") |
| **QPAY POS entry** | Already in `CARRIERS` as `{ id: 'simple', name: 'Simple Mobile', comingSoon: true }`; this spec turns it on |
| **Logo** | Legacy loads it from the brand API (`brandState.logoUrl`). A file is needed (Q2). |
| **Closest patterns** | Activation → ATT / Tracfone. Multi-line → Cricket. Account services → GenMobile (Lookup → Verify → service steps). |
| **Networks** | Verizon (`VZW`) and T-Mobile (`TMO`); BYOP is checked on both |
| **Dealer / auth** | POS dealer, branch-scoped, cookie session (401 → sign-in). No role or permission checks. |
| **Language** | Flows in **English**, like Tracfone / GenMobile / Spectrum / Ultra; only Cricket's flows are bilingual. Spanish later (Q25). |
| **Styling** | Logo only. All colors, tokens and type follow the QPAY POS design system. |

**Simple Mobile features that other carriers don't have** (design them in the shared visual language):

| Feature | Covered in |
|---|---|
| Account Setup **Completed By: Clerk / Customer** (send link + CHECK INFO) | M1 F3 |
| BYOP checked on **two networks** with a network picker; T-Mobile eSIM rules | M1 F2 |
| **Dual-SIM** choice (Physical / eSIM) | M1 F2, F4 |
| **Hotspot** activation | M2 |
| Multi-line limit **5 per account**, counting existing lines | M1 F6 |
| **Per-line SmartPay** finance switch | M1 SmartPay |
| **Past-due shortcut** (skips Verify); **PIN fallback** and **locked** state | M3 |
| **Line lock** | M3 |
| **Device Upgrade** and **Reactivation** | M8, M9 |
| Plan **auto-pay text**, plan details **Plan Name** and **Plan Rate** | M1 F5 |

**Data rule (for now):** show only information that **comes from the API (or the dealer's input) and is shown in legacy**. Response fields that legacy doesn't display stay hidden, even when the response contains them (e.g. device make / model, plan `hotspot`, BYOP network type). See Q12. Ideas for showing such data later are in **`enhancements.txt`** (same folder). They are **not** part of this design.

---

## 2. Service Map (carrier hub)

Legacy Simple Mobile has a landing page with 3 cards (New Line Activation, Hotspot Activation, Lookup Account); every other service sits on the account page after Lookup + Verify. In QPAY POS they become hub tiles (Q3).

| Tile | Hint | Module | Shows when |
|---|---|---|---|
| Activation | F2 | M1 New Line Activation | Always |
| Quick Pay | F3 | M4 Make Payment | Always |
| Account Lookup | F4 | M3 | Always |
| SIM Swap | F5 | M6 | Always |
| Change Plan | F6 | M5 | Always |
| Hotspot Activation | F7 | M2 | Flag `SimpleMobileHotsPotIsEnabled` = true |
| Number Change | F8 | M7 | Always |
| Device Upgrade | F9 | M8 | Always |

- **From the account view only:** M9 Reactivation, M10 Add a Line.
- **Not offered by Simple Mobile:** Add-ons, Bulk Activation, Bill Pay, and a free-amount Quick Pay (Simple Mobile always pays the carrier-quoted plan amount).
- **Pending-order guard (legacy, keep):** while the cart holds an unsent Simple Mobile order (`skuCode = 'spifd-transaction'`):
  - disable the Simple Mobile tiles;
  - show "Please complete or clear the pending transaction in your cart before starting a new one."

---

## 3. Shared Conventions

- **Flow head:** title + description + Simple Mobile logo + step list. Title and description stay the same on every step of a module.
- **Step 1 of every module is CARRIER** (QPAY POS Carrier step with Simple Mobile chosen). Hub tiles open with the carrier already set.
- **Cards:**
  - Form cards: `icon-center` with a dark numbered circle, Title, one-line Description, in a 2-column grid at xl.
  - Plan steps: heading only.
  - Review: label-only cards.
- **Buttons:**
  - Next = **`Continue`**; Back = text "Back".
  - Modules that charge end with **`Add to cart · <amount>`**.
  - SIM Swap and Number Change end with their own confirm button (they call the carrier directly and never touch the cart).
- **Messages:** toast for errors and success; `v-message` for inline status; QPAY POS loader for loading (texts listed per module).
- **Cart hand-off (all carriers):**
  - `Add to cart` puts the items in the **common cart** and returns to **POS home**. No redirect to the Invoice app.
  - The items sent (and their payload) stay exactly as legacy. Payment, and the carrier call that follows it, happen from the cart.
- **Inactive line statuses:** INACTIVE, PASTDUE, PAST_DUE, EXPIRED, DEACTIVATED, SUSPENDED.
- **Formats:** currency with 2 decimals; phone `(XXX) XXX-XXXX`.
- **Tweaks:** one black cog, bottom-right. It appears only when Tweaks mode is on and a Simple Mobile module is open. It uses the same control as the other carriers; the per-module tables are in §M1, §M3, §M5–§M9.

---

# M1 — New Line Activation

## Overview

- **Lines:** 1 to **5** per account. Lines already active on the account count toward the 5.
- **Device per line:** a Simple Mobile phone (from stock or a typed IMEI), or a **BYOP** phone.
  - BYOP phones are checked on Verizon and T-Mobile, then registered.
- **SIM:** physical, eSIM, or dual-SIM (the dealer chooses).
- **Number:** new number or **port-in**.
- **Account:** line 1 creates the customer's account when the device has none. The clerk fills it in, or the customer gets an email link.
- **Pricing:** every plan pick prices **all** lines with the carrier, including multi-line discounts.
- **SmartPay:** stock phones can be financed with SmartPay, line by line.

**Stepper:** CARRIER → DEVICE INTAKE → ACCOUNT SETUP *(conditional)* → DEVICE SETUP → PLAN → REVIEW → `Add to cart`.

**Flow head:** **New Activation** · **Activate a SIM or eSIM** · Simple Mobile logo.

**ACCOUNT SETUP shows only when** the mode is New Line **and** no customer account ID is known yet:

| After DEVICE INTAKE | ACCOUNT SETUP |
|---|---|
| Line 1 · device already has an account (`VALID_ACCOUNT` + status `NEW`) | Removed from the step list |
| Line 1 · no account (`NO_ACCOUNT` / `DUMMY_ACCOUNT`) | Shown |
| Line 1 · BYOP | Shown |
| Line 2+ | Removed (uses line 1's account) |
| M10 Add a Line (existing account) | Removed |

Once an account is created (Clerk) or found (Customer → CHECK INFO), the step leaves the list and the flow moves on.

**Line chip on every card:** **"Line n / 5"**.
- n = existing active lines + committed lines + 1.
- Add the pill **"eSIM"** (eSIM line), **"SIM"** (dual-SIM phone on physical) or **"Hotspot Device"** (M2) when they apply.

| # | Step | Cards | Button |
|---|---|---|---|
| 1 | CARRIER | Carrier step | `Continue` |
| 2 | DEVICE INTAKE | ① Device IMEI · ② SIM Type & Network | `Continue` |
| 3 | ACCOUNT SETUP | ① Completed By · Clerk: ② Account Credentials ③ Account Information ④ Account Address · Customer: ② Send Account Link | `Continue` (Clerk) |
| 4 | DEVICE SETUP | ① Number Source · ② Device Setup · ③ SIM Type *(dual-SIM)* · Port-In: ④ Current Number & Carrier ⑤ Account Credentials ⑥ Account Address | `Continue` |
| 5 | PLAN | heading + plan grid | `Continue` |
| 6 | REVIEW | Lines Information + price box (+ SmartPay switches) | **`Add to cart · <total>`** · secondary **Add Additional Line** |

**Card headers.** Descriptions marked *contextual* are new copy (team to approve).

| Card | Title | Description |
|---|---|---|
| 2·① | Device IMEI | Scan, type, or pick from stock · dial *#06# |
| 2·② | SIM Type & Network | Physical SIM or eSIM. BYOP devices are checked on Verizon and T-Mobile. *(contextual)* |
| 3·① | Completed By | Who will be filling out the Account Information? |
| 3·② Clerk | Account Credentials | ZIP code and a 4-digit PIN to secure the account. *(contextual)* |
| 3·③ Clerk | Account Information | Information Below Optional |
| 3·④ Clerk | Account Address | Customer's address on the account (optional). *(contextual)* |
| 3·② Customer | Send Account Link | Want the Customer to fill out information? Send form to Email? |
| 4·① | Number Source | Activate with a new number or transfer an existing one. |
| 4·② | Device Setup | Confirm the device, ZIP code and SIM for this line. *(contextual)* |
| 4·③ | SIM Type | Use a physical SIM card or activate an eSIM. |
| 4·④ | Current Number & Carrier | The number being ported in and who it's coming from. |
| 4·⑤ | Account Credentials | Required by the losing carrier to release the number. |
| 4·⑥ | Account Address | Name and address on the account being ported. |
| 5 | Select Simple Mobile Plan | Tap any plan to select, or the arrow for full details. |

## F1 — Device IMEI (step 2·①)

| Element | Rule |
|---|---|
| Inventory lookup (one field) | Stock search starts at 3 characters (500 ms pause). Only serialized stock (`carrierSKUTypeID = 1`) is listed. Each row: `skuDesc` + "SN: {serialNumber}". No match: "No devices found". Typed IMEI: digits only, max 18, valid at 15–18. |
| Picked stock phone | Purchase Name `skuDesc` · Serial Number / IMEI `serialNumber` · Price `cost` · pencil to clear |
| Errors | "ESN must be at least 15 digits long" · "This ESN / IMEI has already been added to the order." |

**`Continue`** runs the device check (loader "Loading..." / "Validating"). Results:

| Device check result | What happens |
|---|---|
| Phone of another brand | Toast "This device is registered to another carrier and cannot be used for Simple Mobile." |
| Line 2+ and a different account | Toast "Device is associated with a different account. Please change the IMEI to one that has no existing account associated to it." |
| Old account link with no number (ACTIVE or PASTDUE, no MIN) | Unlinked automatically, then checked again. If that fails: "Unable to process device. Please try again." |
| Number + ACTIVE | Toast "This device is already active and cannot be re-activated." |
| Number + PASTDUE | Toast "Device Past Due. Please use the reactivation flow. Phone number: {number}" |
| VALID_ACCOUNT + NEW | Next step; ACCOUNT SETUP removed |
| DUMMY_ACCOUNT / NO_ACCOUNT | Next step (line 2+ takes line 1's account) |
| Not found, or the check fails | **BYOP** (F2). See Q22. |

**Hotspot mismatch** (alert; `Continue` stays disabled):
- M2 Hotspot with a non-hotspot device: "This device is not a hotspot device. Please go back and choose New Line Activation, or enter a hotspot-eligible IMEI."
- M1 with a hotspot device (`MOBILE_BROADBAND`): "This is a hotspot device. Please go back and choose Hotspot Activation to continue."

## F2 — SIM Type & Network (step 2·②)

**Before the check:** the card says "Checked after you continue" *(contextual)*.

**Branded result** shows the detected type:
- "eSIM" when `isSimRequired = false`; the eSIM number comes from the device check.
- "Dual SIM" when `deviceType = DUAL`.
- "Physical" otherwise.

**BYOP result** (in this order; not available in M2):

1. Message "BYOP: We need a bit more info to verify your device."
2. **ZIP code · required for BYOP check**: 5 digits ("Zip Code is required" / "Zip Code must be 5 digits long"). `Continue` checks both networks.
   - Loader: "Looks like you're bringing your own device! Cool, let's get it registered."
   - While the carrier says pending: "We are registering your device. Please wait..." (retries for up to ~30 s).
3. Result:
   - **Both networks eligible:** message "This device is compatible on more than one network. Please choose which network to activate on." and a **Select network*** dropdown (Verizon / T-Mobile).
   - **One network eligible:** picked automatically.
   - **Neither:** toast with the carrier message, or "Device not eligible". If it timed out: "Verification timed out. Please try again."
4. Once the network is known: success message "Your device is compatible on the {Verizon / T-Mobile} network. **Please use an approved Simple Mobile - {network} network sim card.**"
5. **ZIP** stays editable. Changing it re-runs the check and clears the SIM.
6. **SIM** (hidden for eSIM): 12–20 digits ("SIM is required" / "SIM must be at least 12 digits").
7. **SIM type:**

| Network + device | SIM type control |
|---|---|
| Verizon + dual | Physical / eSIM switch (default Physical) |
| T-Mobile + dual | Locked "Physical only · T-Mobile" |
| eSIM-only | "eSIM only" |
| Physical-only | "Physical" |

8. **Blocked: T-Mobile + eSIM-only.** Error "eSIM is not available on the T-Mobile network. Please try a different device."; `Continue` disabled.
9. **`Continue` registers the device** (loader "Registering Device...").
   - eSIM: the app then fetches the eSIM number. Failure: "Unable to retrieve eSIM information for this device. Please try again."
   - **Verizon + eSIM-only registers automatically** as soon as the network is known.
   - Other failures: "Registration Failed" (or the carrier's description).

Pending checks: Q15, Q16.

## F3 — Account Setup (step 3)

**Completed By:** **Clerk | Customer** tabs; default Clerk.

**Clerk**

| Card | Field | Rule |
|---|---|---|
| ② | Zip Code* | 5 digits; pre-filled from the BYOP ZIP |
| ② | PIN* | Password field with an eye toggle; digits only; 4 digits; no paste/copy. Errors: "PIN is required" · "PIN must be 4 digits long" · "PIN must contain only numbers" · "PIN cannot be four successive ascending or descending numbers" · "PIN cannot be the same four numbers" |
| ② | Confirm PIN* | "Pin Confirm is required" · "Pin and Pin Confirm must be the same" |
| ② | Info | "The PIN will be used to authenticate the customer, it cannot be: **four successive ascending or descending numbers, the same four numbers.**" |
| ③ | First Name, Last Name | Optional |
| ④ | Street, Apt / Suite, City, State (US states and territories) | Optional (Q21) |

- `Continue` creates the account (loader "Creating Account...").
- Success: the account is linked and ACCOUNT SETUP leaves the list.
- Error: the carrier message, or "Account Creation Failed".

**Customer**

| Element | Rule |
|---|---|
| Email Address*, Confirm Email* | "Email is invalid" · "Emails do not match" · "Confirm Email is required" |
| **SEND LINK** | Enabled when both emails are valid. Loader "Sending Email..." → toast "Email sent successfully". The customer receives an email link to create their Simple Mobile account. |
| **CHECK INFO** | Enabled after SEND LINK; editing an email disables it again (Q6). It checks the IMEI again. **Account found** → moves to DEVICE SETUP. **Not found yet** → message "Account not found yet. Please wait for the customer to complete registration." (Q5) |

## F4 — Device Setup (step 4)

| Card | Field | Rule |
|---|---|---|
| ① | Number Source | **New Number \| Port-In Number** (default New Number). Hidden in M2. |
| ② | ESN | Read-only |
| ② | Zip | 5 digits; pre-filled; **read-only for BYOP** |
| ② | SIM | Hidden for eSIM. 12–20 digits, digits only. "This SIM has already been added to the order." **Read-only for BYOP.** |
| ② | Language Preference | EN / ES (default EN) (Q7) |
| ② | Info | "This device is only eligible for a physical SIM." (physical-only phone, not hotspot) |
| ② | BYOP status | "Device is eligible for BYOP. Please enter SIM." / "Device is eligible for BYOP (eSIM)." / pending: "Transaction is pending for this device" / other: carrier message or "Device not eligible." |
| ③ | SIM Type | **Physical \| eSIM** (dual-SIM phone only) (Q18) |
| ④ | Phone Number* | `(xxx) xxx-xxxx`; "Wireless Number is required" / "Wireless Number must be valid" |
| ④ | Please choose carrier* | Select (list below); "Carrier is Required". OTHER shows **Other Carrier***. |
| ⑤ | Account Number* | "The Account Number is required" |
| ⑤ | Number Transfer PIN* | Max 10; "Number Transfer PIN Required" |
| ⑥ | First Name*, Last Name*, Address*, City*, State*, Zip* (5) | Required with their messages; pre-filled from Account Setup when available |

- **Carrier list:** Select, then ASSURANCE WIRELESS, AT&T, BELLSOUTH, BOOST MOBILE, CHITCHAT MOBILE, CLARO, COX COMMUNICATIONS, FRONTIER, GOOGLE VOICE, JOLT MOBILE, LEAP WIRELESS, LYCA MOBILE, MAGIC JACK, PAGE PLUS, QWEST, RED POCKET, SPRINT, TDS METROCOM, TELCEL AMERICA, ULTRA MOBILE, US CELLULAR, VERIZON, VONAGE, WINDSTREAM, then OTHER.
- **Port-in message** from this step on: "Port-in requests can take up to 48 hours to complete".

## F5 — Plan (step 5)

**Plan list:**
- M1: plans with `deviceCategory = HANDSET`, or with no category.
- M2: `HOTSPOT` only.
- None: "No products available".

**Card:** ATT plan stack card **plus the Simple Mobile fields** (don't drop them).

| Card element | Field |
|---|---|
| Title | `name` |
| Price / period | `amount` / `planLenght` |
| **Auto-pay text** (small line under the price) | `autoPay` — shown when present (legacy) |
| Features | DATA `data` · TALK `talk` · TEXT `text` |
| Perks | `abbreviatedDescription[]` |

**Plan details drawer:** ATT drawer **plus** the legacy rows.

| Drawer element | Field |
|---|---|
| Header | Price · Data |
| **Plan Name** | `name` |
| Talk | `talk` |
| **Plan Rate** | `amount` |
| Data | `data` |
| Text | `text` |
| Features | `fullDescription[]`; empty → `abbreviatedDescription` |
| Buttons | "Select This Plan" / "Pick Something Else" |

**Not shown anywhere:** `productCode`, `hotspot`, `fee`, `disclaimer`, `isAddon` (not displayed in legacy).

**Clicking a plan** selects it **and prices all lines** (M1: validate-estimate; M10: add-line estimate).

| Pricing state | What shows |
|---|---|
| Loading | "Calculating total..." |
| OK | `Continue` enabled |
| Carrier error | Error message = carrier `status.message` (e.g. "SIM is not compatible with this device. Please use a Simple Mobile SIM."), or "Estimation failed." |
| No total | "Could not calculate estimate. Please try again." |
| Call failed | Toast |

- `Continue` adds the line to the order and opens REVIEW.
- Back clears the plan and its price.

## F6 — Review (step 6)

**"Lines Information (n/5)":** one collapsible card per line (Cricket pattern) with a **remove** icon. There is no edit (Q8).

| Section | Values |
|---|---|
| Header | "Line {i}" · stock phone `skuDesc`; BYOP line: "Bring Your Own Phone" + **BYOP** chip; typed branded phone: no name (legacy) · "eSIM" chip |
| Device | Serial / IMEI (stock) or ESN · SIM (or eSIM) · Zip · Cost (tax incl.) for stock phones |
| Port | Phone Number · Carrier (port lines) |
| Plan | Plan Name · Plan Code (`carrierProductCode`) · Plan Amount = **carrier price from pricing** (Q14) · chevron → drawer |
| Discounts | name · −$value |
| SmartPay | On / Off (stock phones, when approved) |

**Line rules**
- Remove is disabled when only 1 line is left. Removing a line re-prices the others.
- **Back** takes the last line out and opens its PLAN step again (legacy).

**Price box:**
- Per line: phone `cost` (stock), plan price, discounts as negative rows.
- **Total.**

**Buttons**
- **Add Additional Line:**
  - Hidden in M2.
  - Disabled at 5 lines (existing active + this order).
  - Opens the Cricket "Add another line?" dialog: **Continue adding line** / **Checkout**. Continue adding line starts DEVICE INTAKE for the next line and keeps the account.
- **`Add to cart · <total>`:** enabled with at least 1 line and a total above 0.

## SmartPay (flag `SimpleMobileSmartPayIsEnabled`)

- **Bar:** reuse the QPAY POS **SmartPay bar** under the flow head on every step. Before approval it shows the "SmartPay Check" prompt; after approval, the balance card. Hidden when the flag is off.
- **Per line on Review:** "Finance with SmartPay" **On / Off**, only for lines with a **stock phone**.

| Rule | Behaviour |
|---|---|
| Default | When approval arrives, a line is On while its phone fits the approval left; otherwise Off. A dealer's choice is never overwritten. |
| On disabled | Phone price > approval left after the other On lines. Tooltip "Approval limit reached — turn off another line to enable". |
| At `Add to cart` | If the On phones exceed the approval: toast "SmartPay devices (${x}) exceed the approved amount (${y}). Remove a device from SmartPay and try again." |
| What counts | Only phone prices use up the approval; plans don't |
| No switch | BYOP and typed-IMEI lines |

## Business Rules (M1)

| Rule | Detail |
|---|---|
| BR1 | Device check outcomes as in F1 |
| BR2 | BYOP codes: `0` / `11023` eligible; `10013` pending; anything else not eligible |
| BR3 | T-Mobile: eSIM-only phones blocked; dual-SIM phones forced to Physical |
| BR4 | Max 5 lines including existing active lines. The same IMEI or SIM can't be used twice in one order. |
| BR5 | Every plan pick prices all lines. Prices are matched to lines by position. (Q19) |
| BR6 | Line 1 creates or links the account; lines 2+ never show ACCOUNT SETUP |
| BR7 | Review total = phones + plans − discounts. The activation cart item = plans − discounts; each phone is its own cart item. |
| BR8 | The phone number exists only after activation; none is shown before |

## Cart hand-off (M1)

**Items (unchanged from legacy)**
- One activation item "Simple Mobile Activation - {n} line(s)", carrying all lines; SmartPay data is included when used.
- One item per stock phone.

**Cart rows:** ATT grouping, filled only with what legacy shows for the order (Review and the invoice line card). A row with an empty value is left out.

| Group | Row | Title / value | Price |
|---|---|---|---|
| Line {i} | Plan | `Simple Mobile - {plan.name}` | plan price − discounts |
| Line {i} | Discount | name | −value |
| Line {i} | SIM | "eSIM" or SIM number | 0 |
| Line {i} | IMEI | IMEI (BYOP adds " · BYOD") | 0 |
| Line {i} | Service ZIP | ZIP | 0 |
| Line {i} | Port-In number | formatted number | 0 |
| Device (own group per stock phone) | — | `skuDesc` · serial; "Financed with SmartPay" when On | `cost` |

## Tweaks (M1)

| Control | Options |
|---|---|
| Device path | Stock branded / Typed branded / Typed BYOP |
| Account result | Has account / No account / Dummy account |
| Completed By | Clerk / Customer · not found / Customer · found |
| BYOP networks | Verizon / T-Mobile / Both / Neither / Timed out |
| SIM type | Physical / eSIM / Dual |
| Number type | New / Port-In |
| Lines | 1 / 3 / 5 |
| Discounts | None / Multi-line |
| SmartPay | Flag off / Not checked / Approved (covers all) / Approved (covers 1) |
| Failure | None / Other brand / Already active / Past due / Different account / Registration fail / Account create fail / Pricing error / Plans empty |

---

# M2 — Hotspot Activation

Same as M1, with these differences only:

| Item | Hotspot |
|---|---|
| Entry | Tile **Hotspot Activation** (flag `SimpleMobileHotsPotIsEnabled`). Legacy card text: "Activate a compatible mobile hotspot device. Eligible IMEIs only — data-only plans with Nationwide 5G coverage." |
| Flow head | **Hotspot Activation** · **Activate a mobile hotspot device** (Q9) |
| Device | Must be a hotspot (`MOBILE_BROADBAND`); "Hotspot Device" pill |
| BYOP, Number Source, Port-In | Not shown |
| Plans | `HOTSPOT` only |
| Lines | 1; no Add Additional Line |
| Activation | Marked as hotspot (the cart / invoice shows phone number "N/A") |

---

# M3 — Account Lookup (Lookup → Verify → Account)

**Stepper:** `CARRIER · LOOKUP · VERIFY · ACCOUNT`.

**Flow head:** **Account Lookup** · the standard QPAY POS Account Lookup description.

## LOOKUP

| Field | Rule |
|---|---|
| Lookup Type | **Phone Number** (default) / **ESN** |
| Phone Number | `(xxx) xxx-xxxx`, 10 digits |
| ESN | Digits only, max 18. "ESN is Required" / "ESN must be at least 15 digits long" |

**`Continue`** (loader "Looking up customer...Please wait") finds the account, checks the device, and quietly gets the amount due.

| Result | Outcome |
|---|---|
| Not found / error | Carrier message, then "Account not Found" |
| Account has no lines | "No devices found on this account." |
| **Line 1 is PASTDUE** | **VERIFY is skipped** → ACCOUNT |
| Otherwise | VERIFY |

## VERIFY

| State | Content |
|---|---|
| A · One-time code (default) | "One-Time Password Required." · "To view or change your account, please enter code. We'll send a code to your customer at:" · the number as XXX-XXX-XXXX (ESN lookup: a phone number field instead, Q17) · **Send Code** → field "Please Enter Passcode" → **Check Code**. After sending: "Resend Code in {n}s" (90 s). After a failed check the code must be sent again. |
| B · PIN | When sending or checking returns **12416** or **12503**. "PIN Required" · "To view or change your account, please enter PIN." · number · 4-digit PIN ("PIN must be 4 digits" / "PIN must contain only numbers") · **Enter PIN** |
| C · Locked | When the PIN check returns **12432**. "Sorry You can no longer Proceed." · "Please contact Customer Service to Access Your Account." · "1-888-424-6344 Pin: 56827". Only Back is available. |
| Errors | Red toast with the carrier message (the leading code number removed) |
| Amount Due | "Amount Due" + amount, when one was returned |
| Quick payment | "$ MAKE PAYMENT" is available here, before verification (Q4) |

Success → ACCOUNT.

## ACCOUNT

**Banners**

| Banner | Condition | Text |
|---|---|---|
| Warning | Any line inactive | "Line(s) Need Reactivation" · "{count} line(s) on this account are inactive or expired and need reactivation." · "Select a line below and click Reactivate to restore service." |
| Info | Line 1's plan is outdated and no line is inactive | "Plan No Longer Available" · "This customer's current plan is outdated and cannot be renewed. Please use "Change Plan" to select a current plan before processing payment." |

**Account Information**

| Label | Value |
|---|---|
| Main Phone Number | The verified number |
| Account ID | `billingAccountID` from the device check (Q24) |
| Account Status | Device status |
| Total Active Lines | `deviceCount` |

**Plan Information:** one card per line, "LINE #{i}".

| Field | Value |
|---|---|
| Phone Number | Line 1 formatted; other lines as returned (last 4) |
| Status | Highlighted when inactive |
| Zip Code | Line ZIP |
| Plan Name | `productName`; "Discontinued" when line 1's plan is outdated or there is no `productCode`; "Not Specified" when there is no name |

**Line actions** (shown on line 1 and on any inactive line)

| Line state | Actions |
|---|---|
| Inactive | **Reactivate** (M9) |
| Active | **Upgrade** (M8) · **SIM Swap** (M6) · **Number Change** (M7) · **Change Plan** (M5) |

- **Line locked:** Upgrade and SIM Swap are disabled, with the tooltip "This action is blocked because this line is locked. To unlock line(s), the customer must log in to their account and update their line lock settings, or contact customer support."
- Number Change and Change Plan are not affected by the lock.

**Account buttons**

| Button | Behaviour |
|---|---|
| **Make Payment** (M4) | Shown when there is an amount due |
| **Start New Line** (M10) | Disabled at 5 active lines |
| **Back to Lookup** | Returns to LOOKUP |

Actions started here go straight to their service steps; VERIFY is already done.

## Tweaks (M3)

| Control | Options |
|---|---|
| Lookup by | Phone / ESN |
| Result | Found / Not found / No lines |
| Line 1 status | Active / Past due (skip verify) |
| Verify | Code OK / PIN fallback / Locked |
| Account | All active / Mixed (inactive + past due) / Outdated plan / Line locked |

---

# M4 — Make Payment (Quick Pay tile)

Pays the carrier-quoted amount for the account's lines (legacy: "$ MAKE PAYMENT" on the Verify and Account pages).

**Stepper:** `CARRIER · LOOKUP · REVIEW`. No VERIFY (Q4).

| Element | Content |
|---|---|
| Review card "Account Information" | Account phone (legacy shows this on the Verify page) |
| Price box | **Amount Due** = `totalAmountWithDiscount` (legacy shows only this amount; no per-line prices) |
| Button | **`Add to cart · <amount due>`** |
| Line 1 inactive | No amount; message "This line is inactive. Use Reactivation." *(contextual)* → M9 |
| Plan outdated | "Plan No Longer Available" banner; `Add to cart` disabled; link to M5 |
| No pricing data | "No validation data available. Please try again." |

**Cart:** "Simple Mobile Refill - {n} line(s)" for the amount due; rows per line: Plan (price) and Phone.

---

# M5 — Change Plan

**Stepper:** `CARRIER · LOOKUP · VERIFY · CHANGE · CONFIRM`.

| Step | Content |
|---|---|
| CHANGE | ATT plan grid of **service plans** (F5 card, including the Simple Mobile fields). Single select; `Continue` needs a plan ("Please select a plan"). Empty: "No Products found". The current plan stays in the list. |
| CONFIRM | **Current Plan** "VS" **New Selected Plan**. Same plan chosen: "NO PLAN CHANGE" · "You have chosen not to change your plan." vs **Selected Plan** (Q11). |
| CONFIRM | **Change Effective:** **Next Billing Cycle** (default) / **Immediately** |
| CONFIRM | Warning "*Be aware — All remaining balance and/or remaining days in your current plan will be lost." |
| CONFIRM | **`Agree & Pay`** = `Add to cart · <amount>` |

- **Current plan:** the catalog plan matching line 1's plan code. Otherwise built from the account's eligible plans, with defaults "30 Days" and Unlimited talk/text.
- **Agree & Pay:** prices the change, then adds the cart item "Simple Mobile Plan Change" for the quoted amount. If pricing fails: "Validation failed".
- The change applies to line 1 (the verified number).

## Tweaks (M5)

| Control | Options |
|---|---|
| Effective | Next Billing / Immediately |
| Selection | Different plan / Same plan |
| Current plan | In catalog / Outdated |
| Failure | None / Pricing failed / Plans empty |

---

# M6 — SIM Swap

Works as in legacy: the carrier is called directly, with no cart and no charge.

**Stepper:** `CARRIER · LOOKUP · VERIFY · NEW SIM`.

| Element | Rule |
|---|---|
| Card "New SIM" (*contextual*: "Enter the new SIM card number for this line.") | **New SIM Number***: digits only, max 20, **at least 19** ("SIM is required" / "SIM must be greater than 19 digits") |
| Line locked | Service can't start; same tooltip text as in M3 |
| Button | **Submit Sim** (loader "Processing SIM Swap...") |
| Success | Toast "SUCCESS!! You have successfully Changed your SIM Number" → back to the account (Q10) |
| Error | "SIM Swap failed. Error: {message}" |

## Tweaks (M6)

| Control | Options |
|---|---|
| Line lock | Unlocked / Locked |
| Result | Success / Fail |

---

# M7 — Number Change

Works as in legacy: the carrier is called directly, with no cart and no charge.

**Stepper:** `CARRIER · LOOKUP · VERIFY · CONFIRM`.

| Element | Rule |
|---|---|
| Confirm card | "Number Change" · "Are you SURE you want to Change Your Number?" · no fields |
| Buttons | **YES, Change Number** · Cancel (loader "Changing Phone Number...") |
| Success | Toast "Phone number changed successfully!" → back to the account. The new number is not returned to the screen. |
| Error | "Failed to change phone number. Error: {message}" |

## Tweaks (M7)

| Control | Options |
|---|---|
| Result | Success / Fail |

---

# M8 — Device Upgrade (move the line to a new phone)

**Stepper:** `CARRIER · LOOKUP · VERIFY · NEW DEVICE · REVIEW`.

**NEW DEVICE**

| Card | Field | Rule |
|---|---|---|
| ① Device IMEI | Inventory lookup (as F1) | 15–18 digits, not a duplicate. Picking or typing runs the device check. |
| ① | Result | **Has an account** → "Ineligible" chip + "Device is not eligible for upgrade. Device must not have an existing account."; fields locked. **No account** → eligible; SIM filled and locked when the carrier returns one. **Unknown** → **BYOD** chip, eligible. |
| ② Device Setup | SIM* | At least 19 digits ("SIM must be greater than 19 digits") |
| ② Device Setup | Zip Code* | 5 digits ("Zip Code must be 5 digits long") |

**BYOD at `Continue`:** runs the M1 BYOP check (both networks), then registration. Not eligible → "Device is not eligible for upgrade."

**REVIEW**
- Shows only what legacy shows for the upgrade: the new device's IMEI (and stock `skuDesc` when picked from stock), the "Ineligible" / "BYOD" chip, SIM and Zip Code.
- Button: **`Add to cart · <amount>`**.

**Cart**
- Item "Simple Mobile Device Upgrade" with the new IMEI.
- Price = the value legacy sends today (Q13).

**Line locked:** the service can't start.

## Tweaks (M8)

| Control | Options |
|---|---|
| Device | Stock / Typed no account / Typed has account / BYOD |
| SIM from carrier | Yes / No |
| Line lock | Unlocked / Locked |

---

# M9 — Reactivation

**Entry:** "Reactivate" on an inactive line, or the past-due shortcut from M3.

| Element | Content |
|---|---|
| Title | "Reactivate Service" |
| Line info | "Line to Reactivate" (phone) · Status chip · "ZIP Code" |
| Plans | "Select a Plan": the account's **eligible plans**, shown with catalog details (F5 card). Hotspot line → hotspot plans only. None: "No eligible plans found for this line. Please contact support." |
| Pricing | Clicking a plan prices it; loader "Getting plan pricing...". Success: "Estimated Total" $amount. Failure: carrier message or "Could not calculate estimate. Please try again." |
| Buttons | **Cancel** (back to lookup) · **Reactivate & Pay** = `Add to cart · <estimated total>`, enabled only when priced |

**Cart:** "Simple Mobile Reactivation - {phone}" for the estimated total.

## Tweaks (M9)

| Control | Options |
|---|---|
| Line | Inactive / Past due |
| Device | Phone / Hotspot |
| Plans | Available / None |
| Pricing | OK / Fail |

---

# M10 — Add a Line (existing account)

**Entry:** ACCOUNT → **Start New Line** (disabled at 5 active lines).

This is M1 with these differences:
- ACCOUNT SETUP is never shown.
- The line count continues after the account's active lines (chip "Line n / 5").
- Pricing uses the add-line estimate.
- The order carries the account's billing ID (Q20).

---

## Endpoints (front-end triggers only)

| Call | Used by |
|---|---|
| Brand info · plan catalog (118 activation / 120 service plans) | All · M1/M2 · M5/M9 |
| Inventory search | M1, M8 |
| Device check (`order/device-type`) · delink | M1, M3, M8, CHECK INFO |
| BYOP eligibility (VZW, TMO) · registration · BYOP eSIM number | M1, M8 |
| Create account · send account link | M1 |
| Activation estimate / add-line estimate | M1 / M10 |
| Customer lookup (phone or ESN) | M3–M9 |
| Send code · check code · check PIN | M3 |
| Redemption estimate (amount due / plan change) | M3, M4, M5 |
| SIM swap · phone change (direct) | M6 · M7 |
| Reactivation estimate | M9 |
| Common cart (activation, refill, plan change, upgrade, reactivation run after payment) | M1, M2, M4, M5, M8, M9, M10 |
| Feature flags · security settings (`locationCode` for BYOP) | All |

---

## Response shapes (taken from the legacy code: the fields each screen reads)

Use these shapes for every mock.

- **Real** = seen in a real test response (`legacy flow.txt`).
- **Code** = the field names come from the code; mock values are made up.
- Fields not listed are not read by the screens; don't show them unless §1 says so.
- Every error arrives as `error.response.data.detail` (text). It may start with a code ("12416: …") or contain JSON with `status.message`. The screens show the cleaned message.

**R1 Brand info** (Code)
```json
{ "brandState": { "brandName": "Simple Mobile", "brandId": 82, "logoUrl": "<file>", "countryCode": "US", "serviceName": "", "country": { "id": 1 }, "branchOperations": [] },
  "eligibleProducts": [] }
```

**R2 Plan catalog** (Code; values partly Real) — an array of:
```json
{ "id": 1, "name": "", "productCode": "", "carrierProductCode": "", "amount": 0, "planLenght": "30 Days",
  "data": "", "talk": "", "text": "", "autoPay": "", "hotspot": "", "deviceCategory": "HANDSET | HOTSPOT",
  "abbreviatedDescription": [""], "fullDescription": [""] }
```

**R3 Inventory search** (Real) — an array of:
```json
{ "skuCode": "Samsung", "skuDesc": "Samsung Devices", "serialNumber": "100000012938212", "cost": 101.12,
  "carrierSKUTypeID": 1, "carrierSKUID": 72323, "inventoryID": 150668, "availableQuantity": 1 }
```

**R4 Device check `order/device-type`** (Real)
```json
{ "customerAccount": { "accountID": "750939801", "billingAccountID": null, "deviceCount": 0, "subType": "VALID_ACCOUNT | NO_ACCOUNT | DUMMY_ACCOUNT" },
  "device": { "brand": "SIMPLE_MOBILE", "deviceType": "SMARTPHONE | DUAL | MOBILE_BROADBAND | BYOP", "imei": "…", "isSimRequired": true,
              "make": "ZTE", "model": "TOUCH SCREEN", "status": "NEW | ACTIVE | PASTDUE" },
  "min": null,
  "resources": { "category": null, "sim": null },
  "status": { "code": "0", "message": "Success" } }
```
- Unknown device (BYOP): `status.code = "20100"` and `device = null`.
- R4 is read for **logic only** (messages, steps, eSIM, hotspot). None of its fields are displayed; `make` and `model` stay hidden.

**R5 BYOP eligibility** (Code) — once per network:
```json
{ "status": { "code": "0 | 11023 | 10013 | other", "message": "", "description": "" },
  "response": { "qualificationResult": "qualified",
                "serviceCharacteristics": [ { "name": "deviceCapability", "value": "PSIM | ESIM | DUAL" }, { "name": "isSimRequired", "value": "YES | NO" } ] } }
```

**Smaller responses**

| # | Call | Shape | Source |
|---|---|---|---|
| R6 | BYOP registration | `{ "status": { "code": "0", "description": "" } }` | Code |
| R7 | BYOP eSIM number | `{ "resources": { "sim": "<eSIM number>" } }` | Code |
| R8 | Create account | `{ "id": "<account id>" }` | Code |
| R9 | Send account link | No fields read; success or failure only | Code |
| R10 | Delink | No fields read; success or failure only | Code |

**R11 Activation pricing / add-line pricing** (Real)
```json
{ "totalAmountWithDiscount": 50,
  "orderItems": [ { "planInformation": { "productCode": "205102", "planCost": 25, "planWithDiscount": 25 },
                    "deviceInformation": { "id": "1", "action": "Activation", "esn": "…", "phoneNumber": null },
                    "discounts": [ { "specification": { "name": "Multi-Line Discount", "value": 5 } } ] } ] }
```
- Error form: `{ "status": { "code": "500", "message": "…" } }`.

**R12 Customer lookup** (Code)
```json
{ "customerAccount": { "accountStatus": "ACTIVE", "totalActiveLines": 2, "accountId": "…", "identifier": "<phone or ESN>",
    "devices": [ { "phoneNumber": "3055551001", "status": "ACTIVE", "zipCode": "", "productCode": "", "productName": "",
                   "carrierProductCode": "", "lineLockIndicator": false } ] },
  "eligibleProducts": [ { "productCode": "", "productName": "", "carrierProductCode": "", "planAmount": 0 } ] }
```
- `devices[0]` is the line that was looked up.
- `eligibleProducts` is cut down to plans matching line 1's `carrierProductCode`.

**Verify and direct-service responses**

| # | Call | Shape | Source |
|---|---|---|---|
| R13 | Send code / check code | No fields read on success. An error whose text contains **12416** or **12503** switches to PIN. | Code |
| R14 | Check PIN | `{ "status": { "code": "0", "message": "" } }`. `"12432"` = locked; any other code = message shown. | Code |
| R15 | Redemption pricing (amount due, plan change) | `{ "totalAmountWithDiscount": 50, "orderItems": [ { "planInformation": { "productCode": "", "planCost": 50, "planWithDiscount": 50 }, "deviceInformation": { "phoneNumber": "<last 4>" } } ] }` | Code |
| R16 | SIM swap | `{ "code": "0", "message": "" }` | Code |
| R17 | Phone change | `{ "status": { "code": "0", "message": "" } }` | Code |
| R18 | Reactivation pricing | `{ "totalAmountWithDiscount": 40, "status": { "message": "" } }` | Code |
| R19 | Flags / settings | Feature flag: `true \| false`. Security settings: `{ "locationCode": "", "transactionSecurityOptions": {} }` | Code |

---

## Mock data (★ = real test data; others illustrative)

**Activation**

| Item | Value |
|---|---|
| ★ Stock phone | `{ skuDesc: "Samsung Devices", serialNumber: "100000012938212", cost: 101.12, carrierSKUTypeID: 1 }` |
| ★ Its device check | account `750939801` (`VALID_ACCOUNT`); device `{ brand: "SIMPLE_MOBILE", deviceType: "SMARTPHONE", make: "ZTE", model: "TOUCH SCREEN", isSimRequired: true, status: "NEW" }`; `min: null` → ACCOUNT SETUP removed |
| ★ ZIP / SIM | 33178 / 89014103061006799913 |
| ★ Plan | `{ name: "Simple Mobile (Activation) $50 Unlimited (New Value Prop) / 30 Days", productCode: "205105", carrierProductCode: "SMRTRVZ0050", amount: 50, planLenght: "30 Days", data: "Unlimited", talk: "Unlimited", text: "Unlimited", deviceCategory: "HANDSET" }`. More plans: Q26. |
| ★ 2-line pricing | each line `planCost: 25, planWithDiscount: 25`; `totalAmountWithDiscount: 50` |
| Discount | `{ name: "Multi-Line Discount", value: 5.00 }` |
| BYOP eligible | `{ status: { code: "0" }, response: { qualificationResult: "qualified", serviceCharacteristics: [ { name: "deviceCapability", value: "PSIM" \| "ESIM" \| "DUAL" } ] } }` |
| Account created | `{ id: "750939822" }` |

**Account (mixed status)**

| Item | Value |
|---|---|
| Account | `accountId 750939822` · `identifier 3055551001` · `billingAccountID 0250003366` · `deviceCount 3` · `totalActiveLines 2` |
| Lines | ① 3055551001 · ACTIVE · 33101 · "Simple Mobile $50 Unlimited" ② 1002 · INACTIVE · "Simple Mobile $40 Plan" ③ 1003 · PASTDUE · 10001 · "Simple Mobile $25 Plan" |
| Eligible plans | $25 · $40 · $50 |
| Amount due | $50.00 |
| Reactivation estimate | $40.00 |

---

## Component map (legacy → QPAY POS)

| Legacy | QPAY POS |
|---|---|
| Header + per-step subtitle | Flow head |
| Stepper / horizontal stepper | Flow-head step list |
| Two inventory cards | One inventory lookup |
| Alerts / snackbars | `v-message` / toast |
| Switches (New/Port-In, Clerk/Customer, Physical/eSIM, Next Billing/Immediately) | Tabs |
| Plan carousel + details dialog | Plan stack grid + plan drawer (+ Simple Mobile fields) |
| Review list + right-hand Purchase Details | Lines Information + price box + `Add to cart` |
| SmartPay header button | SmartPay bar |
| OTP / PIN boxes | GenMobile VERIFY step |
| Account page line action pills | Account-view line actions |
| SIM Swap / Number Change bottom sheets | Their own service steps (same behaviour) |
| Dealer support bar | Dropped (Q1) |

---

## Acceptance Criteria

1. The hub shows the tiles in §2 (Hotspot Activation only when its flag is on). Tiles are disabled while an unsent Simple Mobile order is in the cart.
2. Every module starts with CARRIER and uses the conventions in §3.
3. M1:
   - ACCOUNT SETUP shows and hides per the table.
   - BYOP follows F2.
   - Each plan click prices all lines.
   - Review shows "Lines Information (n/5)" and "Add Additional Line" with its dialog.
   - The 5-line and duplicate rules hold.
   - Plan cards show the Simple Mobile fields.
4. M2 offers no BYOP, no port-in and no extra lines.
5. M3:
   - VERIFY goes code → PIN (12416 / 12503) → locked (12432).
   - A PASTDUE line 1 skips VERIFY.
   - ACCOUNT shows the banners, line cards and actions by line state and lock.
6. M6 and M7 never touch the cart. M4, M5, M8, M9 and M10 end in `Add to cart`.
7. All fields, messages and loader texts are exactly as written. Nothing is added beyond this spec.
8. The existing Simple Mobile activation design is updated per §0, not rebuilt, and stays visually consistent with the other carriers.

## Out of Scope

- Legacy direct cash/card payment and its confirmation / receipt pages. Payment always happens in the common cart.
- Port-in status tracking, port correction, and the phone-number refresh: these are shared Invoice / Pending Orders features.
- SmartPay lookup drawer, common cart, payment, receipts (shared).

## Notes for Claude Design

- Build on the QPAY POS project. Read `CLAUDE.md` and `QPAY Design System.html` first.
- **Update the existing Simple Mobile activation design per §0**; don't start a new one.
- Stay consistent with ATT / Tracfone (activation), Cricket (multi-line) and GenMobile (account services). **Keep the Simple Mobile-only features in §1** in the same visual language.
- Step 1 is always CARRIER. Everything chargeable goes to the common cart and the dealer returns to POS home. Build no payment or confirmation screen inside these modules.
- Logo only; QPAY POS tokens for everything else. Flows are in English.
- Fields, actions, rules, enum values and messages here are a closed set traced to legacy. Items marked (Q n) follow the current choice; see `queries.txt`. If something seems missing, ask instead of inventing it.
