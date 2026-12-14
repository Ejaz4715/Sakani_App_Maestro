# `Register-interested` suite — SAKANI-1872

Mobile automation for the **Register of interest** feature (Account → Preferences → Registered interest /
Preference form), built inside the existing Sakani Maestro project. Jira: SAKANI-1872.

| | |
|---|---|
| **Jira** | SAKANI-1872 |
| **Suite** | `Register-interested` → `.maestro/services/register-interested/` |
| **App** | `fi.iwa.sakani` |
| **Build validated** | PRE-4.8.1-1361 (versionName 4.8.1) |
| **Device validated** | Pixel_8 emulator, 1080×2400 |
| **Default account** | 1119880072 (override with `--env NATIONAL_ID=<id>`) |

## Test cases

| TC | File | Scenario | Writes data |
|---|---|---|---|
| SAKANI-1872-TC-001 | `register-interested-view-list.yaml` | User views his registered interest list | No |
| SAKANI-1872-TC-002 | `register-interested-filter-by-category.yaml` | User filters by category (Mega projects / Projects / Brokers / Developers) | No |
| SAKANI-1872-TC-003 | `register-interested-cancel-remove.yaml` | Cancel in the remove mode leaves the list unchanged | No |
| SAKANI-1872-TC-004 | `register-interested-remove-item.yaml` | User removes his registered interest | **Yes** (`writes-data`) |
| SAKANI-1872-TC-005 | `register-interested-submit-preference-form.yaml` | User submits the Preference form | **Yes** (`writes-data`) |

**End-to-end:** `register-interested-e2e.yaml` (SAKANI-1872-E2E-001) logs in once and runs view list → filter by
category → cancel remove → submit Preference form. It does not include TC-004 (so it never deletes the Murcia
registration it needs) and is tagged `writes-data` because it saves the Preference form.

TC-004 and TC-005 are tagged `writes-data`: the runner refuses them without
`--yes-i-understand-this-changes-business-data`.

## Test data dependency

TC-002 and TC-003 expect the account to hold **"Murcia complex project"** under Projects (and nothing under
Mega projects, Brokers and Developers). **TC-004 removes that registration**, so register it again before
re-running TC-002 / TC-003. TC-005 may add a registration (it saves the Preference form).

## Subflows

- `../../subflows/login-4-8-1.yaml` — shared Nafath login on 4.8.1 (uses `clear-overlays.yaml`; the original
  `login.yaml` for 4.7.6 is untouched). Validated on the emulator.
- `subflows/open-registered-interest.yaml` — Account → Preferences → Registered interest.

## Known issues of the environment

- The login waits for Nafath approval (1–3 min on PRE).
- Android ANR dialogs and emulator network drops can fail a run before the assertions; check the debug
  screenshot before calling it a product failure.
