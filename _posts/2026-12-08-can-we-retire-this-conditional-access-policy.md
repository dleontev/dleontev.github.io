---
layout: post
title: "Can We Retire This Conditional Access Policy?"
description: "Review two Microsoft Entra Conditional Access policies, trace a gap in SharePoint MFA coverage, and decide when Finance can retire its original policy."
date: 2026-12-08
permalink: /blog/can-we-retire-this-conditional-access-policy
tags: [Microsoft Entra, Conditional Access, Microsoft 365, Identity]
related_project: /projects/conditional-access-review-checklist/
related_posts:
  - /blog/entra-sign-in-troubleshooting-framework
  - /blog/microsoft-365-service-ownership-framework
---

“Finance was the first department we put on multifactor authentication. Now that we have a staff-wide policy, can we retire the Finance one?”

I'd keep the Finance policy enabled. In this fictional change review, the backup invoice approver still belongs to a group excluded from the staff policy. She uses SharePoint at month-end. If we retire the older policy today, she could finish an approval without either policy requiring multifactor authentication (MFA). From the service desk's perspective, everything could look fine.

<details class="article-toc" markdown="1">
<summary>On this page</summary>
<nav aria-label="On this page" markdown="1">

* Contents
{:toc}
</nav>
</details>

## What would Finance lose if we turned the policy off?

I start with the requirement the Finance owner expects IT to preserve. Every Finance employee who accesses SharePoint Online must satisfy MFA, including the person who covers invoice approvals when the regular approver is away.

Microsoft Entra evaluates each applicable Conditional Access policy. A sign-in must satisfy every applicable policy that's turned on. To retire Finance MFA, I need to identify what will still require MFA for every sign-in it covers today. [How Microsoft Entra applies Conditional Access policies](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-policies)

### Open the policies in the Microsoft Entra admin center

**Security Reader** provides read access to Conditional Access policies. For an approved policy change, use **Conditional Access Administrator**. The policy and group names below belong to the example. [Microsoft's Conditional Access role guidance](https://learn.microsoft.com/en-us/entra/identity/conditional-access/plan-conditional-access)

1. Sign in with your work account. You can go directly to Entra or start in the Microsoft 365 admin center and select **Show all → Admin centers → Identity**. [Microsoft Entra admin center](https://entra.microsoft.com/) · [Microsoft 365 admin center](https://admin.microsoft.com/)
2. If you administer multiple organizations, open **Entra ID → Overview → Properties** and confirm the **Tenant ID** matches the organization named in the change request. [Microsoft's tenant ID guide](https://learn.microsoft.com/en-us/entra/fundamentals/how-to-find-tenant)
3. Go to **Entra ID → Conditional Access → Policies**. Open **Finance MFA** by name and record its current **Enable policy** setting.
4. Under **Assignments**, open **Users or workload identities** and read both **Include** and **Exclude**. Open **Target resources** and check the included and excluded resources. Review **Network** and **Conditions** for restrictions that could change the result for a different office, device, or client.
5. Under **Access controls**, open **Grant** and record the exact requirement. If several controls are selected, check whether the policy requires **all** or **one** of them. Open **Session** for any additional requirements. Return to **Policies**, open **Staff MFA**, and repeat the comparison. [Microsoft's guide to policy settings](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-policies)

| Setting | Finance MFA · proposed for retirement | Staff MFA · proposed replacement |
| --- | --- | --- |
| State | On | On |
| Included users | Finance staff group | Staff group, including Finance employees |
| Excluded users | Emergency access group | Emergency access group **and rollout hold group** |
| Target resource | SharePoint Online | SharePoint Online |
| Grant control | Require MFA | Require MFA |
| Other conditions and session controls | None | None |

### Find out who is still on rollout hold

1. In Entra, go to **Entra ID → Groups → All groups**. Search for the group listed under **Exclude** in Staff MFA and open it. If group names are similar, match the group's **Object ID** to the policy assignment where available.
2. Select **Members** and look for the backup approver. If a member is another group, open that group under **All groups** and review its **Members** as well. Conditional Access includes nested membership when evaluating group assignments.
3. Return to the rollout hold group and select **Owners** to identify whom to ask about the exception. Then check **Members** for the Finance staff and Staff groups so you can explain both the inclusion and the exclusion. [Manage Microsoft Entra groups](https://learn.microsoft.com/en-us/entra/fundamentals/how-to-manage-groups) · [Conditional Access group assignment rules](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-users-groups)

In this case, Priya belongs to Finance staff, Staff, and rollout hold. The hold was created to move employees to Staff MFA in stages. An exclusion takes precedence within the policy that defines it, so Staff MFA skips Priya while Finance MFA still covers her.

## Two people opening the same SharePoint site

Both employees open the same invoice library from a Windows browser. These are the expected results from the assignments above.

| Person | Which policies require MFA today? | What would require MFA after retirement? |
| --- | --- | --- |
| Alex, a regular invoice approver | Finance MFA and Staff MFA | Staff MFA |
| Priya, the backup approver on rollout hold | Finance MFA only | Neither of these policies |

Priya's case is enough to stop the change. To approve it later, I'd check the entire Finance group against the replacement's assignments, including membership inherited through other groups. Then I'd check whether differences in resources, clients, locations, device conditions, or session controls leave another gap. The two browser examples show how one such gap can affect a real task.

Another enabled policy might cover Priya. Read its grant controls before counting it. If it accepts **either** MFA **or** a compliant device, a compliant laptop can satisfy that policy on its own. Finance still needs a policy that requires MFA for that sign-in. [How Conditional Access combines grant controls](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-grant)

## What evidence would change the decision?

Ask the rollout owner why Priya is still on hold and what else uses that group. If the exception is still needed, record its owner and review date, and keep Finance MFA in place. If the owner approves a membership correction, make it as a separate change. Leaving Finance MFA on while verifying the correction preserves coverage and makes an unexpected result easier to trace.

### Run What If for the two approvers

1. In Entra, select **Entra ID → Conditional Access → Policies → What If**.
2. Choose **Priya** as the user. In the target resource picker, search for **Office 365 SharePoint Online**. Set the device platform to **Windows** and the client app to **Browser**. Supply any other conditions used by the policies you're comparing, such as the location of the sign-in. [Microsoft's resource name reference](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-service-principal-table)
3. Select **What If** to run the evaluation. With the example settings, Finance MFA should appear among policies that apply. Find Staff MFA among those that don't apply and read the reason. Run it again for **Alex**, keeping everything else the same. Both policies should apply to him.
4. After an approved correction, repeat Priya's evaluation. Check the replacement's grant control and confirm its state is **On** in the policy list. What If includes report-only policies. If Finance normally opens the library through Teams, also verify that workflow because the simulation doesn't evaluate service dependencies. [Microsoft's What If guide](https://learn.microsoft.com/en-us/entra/identity/conditional-access/what-if-tool)

### Match the SharePoint task to a sign-in event

1. With Finance MFA still on, ask Priya to open the invoice library through her usual link. From the Microsoft 365 homepage, the alternative path is **App launcher → SharePoint → Finance site → invoice library**. Have her use her own account and confirm the agreed task works. Note the time and time zone. After a membership correction, choose a sign-in that obtains a new token so Entra evaluates the updated assignment. [Sign in to SharePoint](https://support.microsoft.com/en-us/sharepoint/get-started-with-sharepoint/sign-in-to-sharepoint) · [Group changes and token issuance](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-policies)
2. In the Entra admin center, open **Entra ID → Monitoring & health → Sign-in logs**. Set the date range around the test. Filter by **Username** for Priya's work account and **Resource** for SharePoint. Match the event time to her attempt, accounting for the time zone displayed to the administrator. If the browser reused an existing session, also check **User sign-ins (non-interactive)** for the resource token request. [Microsoft's sign-in investigation guide](https://learn.microsoft.com/en-us/entra/identity/conditional-access/troubleshoot-conditional-access)
3. Open the matching event. On **Conditional Access**, find **Staff MFA** and read its individual result. For the corrected case, the expected result is **Success** on the enabled replacement. If it shows **Not applied**, open the policy details from that row to inspect why. An overall successful sign-in alone doesn't answer the retirement question.
4. Open **Authentication Details** and check how MFA was satisfied. A prior MFA claim can satisfy the requirement without a new prompt. Under **Basic info**, capture the **Request ID**. Record the event time in UTC, the resource, the replacement policy result, and Finance's confirmation together in the change ticket. [Microsoft's sign-in log field guide](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-in-log-activity-details)

If the replacement policy itself needs editing, test the proposed settings in a report-only copy while the original protection stays on. A report-only result is a prediction. Before retiring Finance MFA, verify the replacement in its enforced state on a new sign-in evaluation. [Microsoft's guidance on validating policy changes](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-report-only)

## The retirement decision I'd record

| Change record | Entry |
| --- | --- |
| Decision | **Keep Finance MFA enabled.** |
| Open finding | The staff policy excludes the backup approver. Finance MFA is the only policy in this review that requires MFA for her SharePoint sign-in. |
| Next action | The identity administrator and rollout owner will review the hold group. Finance will identify a suitable time to verify the backup approval workflow. |
| Evidence needed for approval | The scope comparison accounts for every Finance user and access path covered today. Representative sign-ins show the replacement enforcing MFA, including for the backup approver. Finance confirms the workflow works. |

## How I'd retire the policy once the evidence supports it

Before the change window, I'd save the original policy ID, state, and settings with the comparison. I'd ask a second administrator to review the exclusions, including the emergency access accounts, and confirm who can restore the policy. The change record should identify the approver, the rollback trigger, and the person Finance or the service desk can reach during the window. [Microsoft's emergency access guidance](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access) · [NIST guidance on change control and impact analysis, CM-3 and CM-4](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-53r5.pdf#page=125)

For the current example, the decision is still to keep Finance MFA on. Once the review supports retirement, the change owner can use the following steps during the approved window.

1. In Entra, open **Entra ID → Conditional Access → Policies → Finance MFA**. Match the policy to the ID in the change record. Set **Enable policy → Off**, then select **Save**. Return to **Policies** and confirm Finance MFA is off and the replacement remains on.
2. To verify the configuration change, open **Entra ID → Monitoring & health → Audit logs**. Set the date range, choose **Service → Conditional Access**, and select **Apply**. Open the event for the policy update and inspect **Modified Properties** for the state change. Record the event alongside the change approval. [Microsoft's Conditional Access audit log walkthrough](https://learn.microsoft.com/en-us/entra/identity/conditional-access/troubleshoot-policy-changes-audit-log)
3. Repeat the SharePoint task and sign-in log checks above. If a required sign-in has lost MFA coverage, return to **Policies → Finance MFA**, set **Enable policy → On**, select **Save**, and verify coverage on a subsequent evaluation. If approvals are blocked, inspect the policy responsible and use the rollback for the change that introduced the block. Re-enabling Finance MFA cannot relax another policy's controls.

I'd schedule deletion once the agreed observation period includes a successful check of the backup workflow. At month-end, the next administrator should be able to open the change record and answer one question. **Which policy required MFA when the backup approver accessed SharePoint, and which sign-in event shows it?**
