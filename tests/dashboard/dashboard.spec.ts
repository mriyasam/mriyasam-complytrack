import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.beforeEach(async ({ context, request }) => {
  const response = await request.get("http://127.0.0.1:4555/test/session");
  const { cookieName, cookieValue } = await response.json();
  await context.addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
});
test("v1.5 dashboard keeps approved panels and band drilldown opens matching employees", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (
      m.type() === "error" &&
      /hydration|hydrated|Invalid hook|Minified React/i.test(m.text())
    )
      errors.push(m.text());
  });
  await page.goto("/workspace");
  await expect(
    page.getByRole("heading", {
      name: "Compliance overview",
      exact: true,
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("Rules pending approval", { exact: false }),
  ).toBeVisible();
  await page.screenshot({
    path: `/workspace/work/dashboard-${info.project.name}.png`,
    fullPage: true,
    caret: "initial",
  });
  await expect(page.locator(".kpi-card")).toHaveCount(5);
  await expect(page.locator(".donut, .category-chart")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Open a report" }),
  ).toBeVisible();
  await page
    .locator(".band-chart")
    .getByRole("link", { name: /^100%/ })
    .click();
  await expect(page).toHaveURL(/band=100/);
  await expect(page.getByText("18 matching employees")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await page.getByRole("button", { name: "Next ›", exact: true }).click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  const name = page
    .locator("tbody tr")
    .first()
    .locator(".employee-link")
    .first();
  await name.click();
  await expect(
    page.getByRole("heading", { name: "Employee documents" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Employee details" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to previous list" }).click();
  await expect(page).toHaveURL(/band=100/);
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  expect(errors).toEqual([]);
});
test("search, empty states, sorting and page size work without viewport overflow", async ({
  page,
}) => {
  await page.goto("/workspace/employees");
  await page
    .getByLabel("Employee name or ID", { exact: true })
    .fill("SYN-0001");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByText("1 matching employees")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page
    .getByLabel("Employee name or ID", { exact: true })
    .fill("No matching person");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByText("No records match these filters.")).toBeVisible();
  await page.getByRole("link", { name: "Reset filters" }).click();
  await page.getByRole("button", { name: "Last name", exact: false }).click();
  await expect(page).toHaveURL(/desc=true/);
  await expect(page.locator("tbody tr").first()).toContainText("Employee 042");
  await page
    .getByRole("combobox", { name: "Rows per page" })
    .selectOption("25");
  await expect(page.locator("tbody tr")).toHaveCount(25);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("v1.5 report shortcuts retain filters and explain unapproved rules", async ({
  page,
}) => {
  await page.goto("/workspace?risk=60&cohort=licensing");
  await page
    .locator(".dashboard-sidebar")
    .getByRole("link", { name: "Document Follow-up" })
    .click();
  await expect(page).toHaveURL(/risk=60/);
  await expect(page).toHaveURL(/cohort=licensing/);
  await expect(
    page.getByRole("heading", { name: "Document Follow-up", exact: true }),
  ).toBeVisible();
  await page.goto("/workspace/reports/renewal-forecast");
  await expect(
    page.getByText("No approved renewal dates fall in this risk window.", {
      exact: false,
    }),
  ).toBeVisible();
});
test("viewer navigation and data stay scoped to assigned employee", async ({
  page,
  context,
  request,
}) => {
  const { cookieName, cookieValue } = await (
    await request.get("http://127.0.0.1:4555/test/session?mode=viewer")
  ).json();
  await context.addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/workspace");
  await expect(
    page
      .getByRole("navigation")
      .getByRole("link", { name: "Employees", exact: true }),
  ).toHaveCount(0);
  await page.goto("/workspace/employees");
  await expect(
    page.getByRole("heading", { name: "Access isn’t enabled for this screen" }),
  ).toBeVisible();
  await page.goto("/workspace/reports/employee-compliance");
  await expect(page.getByText("1 matching employees")).toBeVisible();
});

test("unavailable data produces a useful error without exposing internal details", async ({
  page,
  context,
  request,
}) => {
  const { cookieName, cookieValue } = await (
    await request.get("http://127.0.0.1:4555/test/session?mode=fail")
  ).json();
  await context.addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/workspace");
  await expect(
    page.getByRole("heading", { name: "This view couldn’t be loaded" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("v1.5 risk card opens the configured renewal items", async ({
  page,
  context,
  request,
}) => {
  const { cookieName, cookieValue } = await (
    await request.get("http://127.0.0.1:4555/test/session?mode=renewals")
  ).json();
  await context.addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/workspace");
  await page
    .locator(".kpi-card")
    .filter({ hasText: "Employees at risk" })
    .click();
  await expect(page.getByText("2 matching items")).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(2);
});

test("dashboard selectors are native controls populated with scoped employee data", async ({
  page,
}) => {
  await page.goto("/workspace");
  await expect(page.locator("img")).toHaveCount(1);
  const status = page.getByRole("combobox", {
    name: "Employee status",
    exact: true,
  });
  await status.selectOption("active");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.locator(".kpi-card").first()).toContainText("42");
  await expect(page.locator("datalist option")).toHaveCount(42);
  await page
    .getByRole("combobox", { name: "Cohort", exact: true })
    .selectOption("licensing");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/cohort=licensing/);
});
test("external superadmin is hidden from the rendered user list and explanatory text", async ({
  page,
}) => {
  await page.goto("/admin/users");
  await expect(
    page.getByRole("heading", { name: "User management", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("m@mriyas.com", { exact: false })).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: "sample@bridgewayconnections.ca" }),
  ).toBeVisible();
});
test("employee names can be edited and last names are saved in uppercase", async ({
  page,
}) => {
  await page.goto(
    "/workspace/employees/00000000-0000-4000-8000-000000000001/edit",
  );
  await page.getByLabel("First name", { exact: true }).fill("Example");
  await page.getByLabel("Last name", { exact: true }).fill("test family");
  await page.getByRole("button", { name: "Save employee" }).click();
  await expect(
    page.getByRole("heading", { name: "Example TEST FAMILY", exact: true }),
  ).toBeVisible();
});
test("admin destinations provide live templates, cohort selectors and reminder preferences", async ({
  page,
}) => {
  await page.goto("/admin/templates");
  await expect(
    page.getByRole("heading", { name: "Template management", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Template name").fill("Synthetic template");
  await page.getByLabel("Template text").fill("Synthetic version one");
  await page.getByRole("button", { name: "Save template" }).click();
  await expect(
    page.getByRole("cell", { name: "Synthetic template", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/cohorts");
  await expect(
    page.getByRole("heading", { name: "Manage cohorts", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("combobox", { name: "Cohort", exact: true })
      .locator("option"),
  ).toHaveCount(3);
  await page.goto("/admin/reminders");
  await page.getByLabel("Enable browser pop-ups").check();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Reminder preferences saved.")).toBeVisible();
  await page.getByRole("button", { name: "Show test pop-up" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("header greets the signed-in user and menus are exclusive and dismiss automatically", async ({
  page,
}) => {
  await page.goto("/workspace");
  await expect(
    page.getByText("Welcome, Sample!", { exact: true }),
  ).toBeVisible();
  const reports = page
    .locator(".portal-nav details")
    .filter({ has: page.locator("summary", { hasText: "Reports" }) });
  const admin = page
    .locator(".portal-nav details")
    .filter({ has: page.locator("summary", { hasText: "Admin" }) });
  await reports.locator("summary").click();
  await expect(reports).toHaveAttribute("open", "");
  await admin.locator("summary").click();
  await expect(admin).toHaveAttribute("open", "");
  await expect(reports).not.toHaveAttribute("open", "");
  await page.locator(".portal-main").click({ position: { x: 5, y: 5 } });
  await expect(admin).not.toHaveAttribute("open", "");
  await page.locator(".portal-account summary").click();
  await expect(
    page.getByRole("link", { name: "Reset password", exact: false }),
  ).toHaveAttribute("href", "https://passwordreset.microsoftonline.com/");
  await page.getByRole("link", { name: "My profile", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "My profile", exact: true }),
  ).toBeVisible();
  await expect(page.locator('details[name="portal-menu"][open]')).toHaveCount(
    0,
  );
  await admin.locator("summary").click();
  await page.keyboard.press("Escape");
  await expect(admin).not.toHaveAttribute("open", "");
});
test("user management uses shared filters, sortable grid, pager and access controls", async ({
  page,
}) => {
  await page.goto("/admin/users");
  await expect(page.locator(".filter-panel")).toBeVisible();
  await expect(page.locator(".data-grid")).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "Rows per page" }),
  ).toBeVisible();
  await page
    .getByRole("searchbox", { name: "Search users" })
    .fill("No matching account");
  await page
    .getByRole("button", { name: "Apply filters", exact: true })
    .click();
  await expect(page.getByText("No users match these filters.")).toBeVisible();
  await page.getByRole("link", { name: "Reset filters", exact: true }).click();
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(
    page.getByRole("checkbox", { name: "Dashboard access", exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "User management access", exact: true }),
  ).toBeDisabled();
});

test("dashboard and employee directory start collapsed and expand live document rows", async ({
  page,
}) => {
  for (const path of ["/workspace", "/workspace/employees"]) {
    await page.goto(path);
    await expect(page.locator(".employee-expansion")).toHaveCount(0);
    const button = page.locator(".expand-employee").first();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    const panel = page.locator(".employee-expansion");
    await expect(panel).toBeVisible();
    await expect(panel.locator("tbody tr")).toHaveCount(10);
    await panel
      .getByRole("combobox", { name: "Document status", exact: true })
      .selectOption("complete");
    await expect(
      panel.getByText("No documents match these filters."),
    ).toBeVisible();
    await button.click();
    await expect(panel).toHaveCount(0);
    await expect(button).toHaveAttribute("aria-expanded", "false");
  }
});
test("document details expose compliance inclusion and lock Continuing Education off", async ({
  page,
}) => {
  await page.goto("/workspace/documents/00000000-0000-4000-8000-000000080000");
  await expect(
    page.getByRole("heading", { name: "Continuing Education", exact: true }),
  ).toBeVisible();
  const included = page.getByRole("checkbox", {
    name: "Include in compliance calculation",
    exact: true,
  });
  await expect(included).not.toBeChecked();
  await expect(included).toBeDisabled();
  await page.goto("/workspace/documents/00000000-0000-4000-8000-000000000100");
  await page
    .getByRole("checkbox", {
      name: "Include in compliance calculation",
      exact: true,
    })
    .uncheck();
  await page.getByRole("button", { name: "Save document settings" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Document settings saved.",
  );
});
test("report export respects the current filter and returns CSV", async ({
  page,
}) => {
  await page.goto("/workspace/reports/employee-compliance?band=100");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export results", exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("employee-compliance.csv");
  expect(await download.failure()).toBeNull();
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv.trim().split(/\r?\n/)).toHaveLength(19);
});

test("document administration creates definitions and preserves independent warning draft values", async ({
  page,
}) => {
  await page.goto("/workspace/documents/new");
  await page
    .getByLabel("Document name", { exact: true })
    .fill("Synthetic new requirement");
  await page
    .getByRole("button", { name: "Create document", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Synthetic new requirement",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Initial due", exact: true })
    .selectOption("start_date");
  await page
    .getByRole("combobox", { name: "Initial warning unit", exact: true })
    .selectOption("none");
  await expect(
    page.getByRole("spinbutton", {
      name: "Initial warning quantity",
      exact: true,
    }),
  ).toBeDisabled();
  await expect(
    page.getByRole("spinbutton", {
      name: "Initial warning quantity",
      exact: true,
    }),
  ).toHaveValue("");
  await page
    .getByRole("combobox", { name: "Renewal rule", exact: true })
    .selectOption("interval");
  await page
    .getByRole("spinbutton", { name: "Validity quantity", exact: true })
    .fill("12");
  await page
    .getByRole("combobox", { name: "Renewal warning unit", exact: true })
    .selectOption("days");
  await page
    .getByRole("spinbutton", { name: "Renewal warning quantity", exact: true })
    .fill("7");
  await page
    .getByRole("button", { name: "Save rule draft", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Rule draft saved.");
  await expect(
    page.getByRole("spinbutton", {
      name: "Initial warning quantity",
      exact: true,
    }),
  ).toBeDisabled();
  await expect(
    page.getByRole("spinbutton", {
      name: "Renewal warning quantity",
      exact: true,
    }),
  ).toHaveValue("7");
});

test("admin user management hides Super Admins and locks peer administrator access fields", async ({
  page,
  context,
  request,
}) => {
  const { cookieName, cookieValue } = await (
    await request.get("http://127.0.0.1:4555/test/session?mode=ordinaryadmin")
  ).json();
  await context.addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto("/admin/users");
  await expect(page.getByText("m@mriyas.com", { exact: false })).toHaveCount(0);
  await expect(
    page.locator('#user-editor option[value="super_admin"]'),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Peer", exact: true }).click();
  const editor = page.locator("#user-editor");
  await expect(
    editor.getByRole("combobox", { name: "Role", exact: true }),
  ).toBeDisabled();
  await expect(
    editor.getByRole("checkbox", { name: "Active", exact: true }),
  ).toBeDisabled();
  await expect(
    editor.getByRole("checkbox", { name: "Dashboard access", exact: true }),
  ).toBeDisabled();
});
