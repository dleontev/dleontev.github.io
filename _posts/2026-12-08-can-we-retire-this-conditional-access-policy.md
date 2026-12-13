---
layout: post
title: "Can We Retire This Conditional Access Policy?"
description: "Follow a Finance policy review from Microsoft Entra group assignments to SharePoint sign-in evidence and a documented retirement decision."
date: 2026-12-08
last_modified_at: 2026-12-08T22:58:00-08:00
permalink: /blog/can-we-retire-this-conditional-access-policy
tags: [Microsoft Entra, Conditional Access, Microsoft 365, Identity]
related_project: /projects/conditional-access-review-checklist/
related_posts:
  - /blog/entra-sign-in-troubleshooting-framework
  - /blog/microsoft-365-service-ownership-framework
---

Finance was the first department to require multifactor authentication (MFA) for SharePoint. When a staff-wide policy followed, the original Finance policy went on the cleanup list. Could we retire it before the next invoice run?

In this fictional review, Alex approves invoices and Priya covers for him at month-end. Both open the same SharePoint library from a Windows browser. Before I sign off on retirement, I want to know which policy will require MFA for each of them.

<details class="article-toc" markdown="1">
<summary>On this page</summary>
<nav aria-label="On this page" markdown="1">

* Contents
{:toc}
</nav>
</details>

## Compare the two policies
{: #what-would-finance-lose-if-we-turned-the-policy-off}

Microsoft Entra evaluates all enabled Conditional Access policies that apply to a sign-in. Start by comparing what each policy requires and who falls within its scope.

| Setting | Finance MFA | Staff MFA |
| --- | --- | --- |
| State | On | On |
| Included group | Finance staff | Staff, including Finance |
| Excluded groups | Emergency access | Emergency access **and rollout hold** |
| Target resource | SharePoint Online | SharePoint Online |
| Grant control | Require MFA | Require MFA |
| Other conditions or session controls | None | None |

The difference worth investigating is the rollout hold. It was created to move employees to Staff MFA in stages. Who still belongs to it?

### Where to find the settings in Entra
{: #open-the-policies-in-the-microsoft-entra-admin-center}

1. Sign in to the [Microsoft Entra admin center][entra]. From the [Microsoft 365 admin center][m365], the route is **Show all → Admin centers → Identity**. Security Reader provides read access to the policies.
2. If you manage several tenants, confirm the **Tenant ID** under **Entra ID → Overview → Properties**. Then open **Entra ID → Conditional Access → Policies → Finance MFA**.
3. Record the **Enable policy** setting. Under **Assignments → Users or workload identities**, read **Include** and **Exclude**. Check **Target resources**, **Network**, and **Conditions** for differences in resources, locations, devices, or clients.
4. Under **Access controls**, review **Grant** and **Session**. If several grant controls are selected, record whether Entra requires *all* or *one* of them. Repeat for **Staff MFA**.

### Check who is on rollout hold
{: #find-out-who-is-still-on-rollout-hold}

1. Open **Entra ID → Groups → All groups**. Find the group named in the Staff MFA exclusion. If names are similar, confirm the group's object ID.
2. Open **Members**. Follow any nested groups when checking effective membership. Open **Owners** to find the person who can explain the hold.
3. Check Alex and Priya against the Finance staff, Staff, and rollout hold groups. Both approvers belong to the first two. Priya also belongs to rollout hold.

## Follow the two sign-ins
{: #two-people-opening-the-same-sharepoint-site}

An exclusion wins over an inclusion within the same policy. Here's what the assignments predict when each approver opens the library.

| Approver | Policies requiring MFA today | If Finance MFA is retired |
| --- | --- | --- |
| Alex | Finance MFA and Staff MFA | Staff MFA still requires MFA |
| Priya | Finance MFA only | Neither of these policies requires MFA |

**I'd keep Finance MFA enabled.** Priya could still approve an invoice after retirement. Finance might see a successful approval while IT had quietly removed the policy requiring MFA for it.

Another enabled policy could cover Priya. Check its exact grant controls before counting it. A policy that accepts *either MFA or a compliant device* lets a compliant laptop satisfy that policy on its own. Finance requires MFA for this task.

## What would change the decision?
{: #what-evidence-would-change-the-decision}

First, ask the group owner why Priya is still on hold and what else uses that group. If the hold is still needed, document its owner and review date. If it can end, handle the membership correction as a separate change and leave Finance MFA on while you verify the result.

One uncovered approver is enough to defer retirement. Before approving it, compare the replacement's assignments and controls against the full population and access paths covered by Finance MFA. Use Alex and Priya to test what that comparison predicts.

### Run What If for both approvers
{: #run-what-if-for-the-two-approvers}

1. Open **Entra ID → Conditional Access → Policies → What If**. Choose **Priya**, target **Office 365 SharePoint Online**, and select **Windows** and **Browser**. Supply any additional conditions the policies use.
2. Select **What If**. Before a correction, Finance MFA should apply. Find Staff MFA in the policies that don't apply and read the reason. Repeat for Alex with the same inputs. Both policies should apply to him.
3. After an approved correction, rerun Priya's case and check the replacement's grant control. Confirm the policy is **On**. What If also lists report-only policies. If Finance opens invoices through Teams, test that workflow too. The simulation doesn't evaluate service dependencies.

If the replacement policy needs different settings, test a report-only copy while the original protection stays on. The next check is an actual sign-in with the replacement enforced.

### Verify the SharePoint task and the sign-in
{: #match-the-sharepoint-task-to-a-sign-in-event}

1. Ask Priya to open the invoice library with her own account using her usual link, or **App launcher → SharePoint → Finance site → invoice library**. Agree on a representative approval check and note its time and time zone. After a group change, verify a sign-in that obtains a new token.
2. Open **Entra ID → Monitoring & health → Sign-in logs**. Filter by **Username**, **Resource**, and the time of Priya's test. If the browser reused a session, also check **User sign-ins (non-interactive)** for the SharePoint token request.
3. Open the event's **Conditional Access** tab. Find **Staff MFA** and check its individual result. After the correction, expect **Success**. If it shows **Not applied**, open the policy details and inspect the reason.
4. Under **Authentication Details**, check how MFA was satisfied. An existing MFA claim can satisfy the policy without a fresh prompt. From **Basic info**, capture the **Request ID**. Record the UTC time, resource, policy result, and Finance's confirmation in the change ticket.

### What goes in the change record
{: #the-retirement-decision-id-record}

| Field | Entry for this review |
| --- | --- |
| Decision | Keep Finance MFA on. |
| Finding | Staff MFA excludes the backup invoice approver. Finance MFA still covers her SharePoint access. |
| Owner and next action | The identity administrator and rollout owner review the hold. Finance identifies a time to test backup approval. |
| Reopen when | The scope review accounts for all covered users and access paths. Sign-in evidence confirms the replacement requires MFA, and Finance verifies the task. |

## Retire the policy in an approved change window
{: #how-id-retire-the-policy-once-the-evidence-supports-it}

Once the evidence supports retirement, save the original policy ID, state, and settings. Have a second administrator review the exclusions, including emergency access. Record who approved the change, who can restore the policy, and whom Finance should contact.

1. Using the **Conditional Access Administrator** role, open **Entra ID → Conditional Access → Policies → Finance MFA**. Match its ID to the change record. Set **Enable policy → Off**, select **Save**, and confirm the replacement is still on.
2. Open **Entra ID → Monitoring & health → Audit logs**. Set the date range, filter **Service** to **Conditional Access**, and select **Apply**. Open the policy update and check **Modified Properties** for the state change.
3. Repeat the SharePoint task and sign-in checks. If required MFA coverage is missing, return to **Policies → Finance MFA**, set **Enable policy → On**, save, and verify coverage on a new evaluation. If Finance is blocked, identify the enforcing policy before rolling back the change that caused the block.

Keep the disabled policy available through the agreed observation period. I'd schedule deletion once Finance has verified the backup workflow and a colleague can use the recorded request ID to see which policy required MFA at month-end.

## References

- **Policy review** — [Plan a Conditional Access deployment][plan], [user and group assignments][groups], and [grant controls][grant].
- **Testing** — [Conditional Access What If][whatif] and [report-only evaluation][reportonly].
- **Sign-in evidence** — [Investigate Conditional Access results][investigate] and [read sign-in event details][signin].
- **Change and recovery** — [Audit Conditional Access changes][audit], [manage emergency access accounts][emergency], and [NIST change control and impact analysis (CM-3 and CM-4)][nist].

[entra]: https://entra.microsoft.com/
[m365]: https://admin.microsoft.com/
[plan]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/plan-conditional-access
[groups]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-users-groups
[grant]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-grant
[whatif]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/what-if-tool
[reportonly]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-report-only
[investigate]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/troubleshoot-conditional-access
[signin]: https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-in-log-activity-details
[audit]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/troubleshoot-policy-changes-audit-log
[emergency]: https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access
[nist]: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53r5.pdf#page=125
