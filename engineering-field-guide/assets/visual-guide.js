'use strict';
(() => {
  const sections = [...document.querySelectorAll('[data-exhibit]')];
  const allLinks = document.querySelectorAll('.visual-nav a');
  const menu = document.querySelector('.visual-mobile');
  const footer = document.querySelector('.visual-next');
  const prev = footer.querySelector('.visual-previous');
  const next = footer.querySelector('.v-next');
  function render(focus){
    const chosen = sections.find(s=>'#'+s.id===location.hash) || sections[0];
    const index = sections.indexOf(chosen);
    for(const s of sections) s.hidden=s!==chosen;
    for(const link of allLinks){
      if(link.hash==='#'+chosen.id)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    menu.open=false;
    prev.hidden=index===0;next.hidden=index===sections.length-1;
    for(const [link,section,prefix] of [[prev,sections[index-1],'Previous'],[next,sections[index+1],'Next']]){
      if(!section)continue;
      const title=[...allLinks].find(a=>a.hash==='#'+section.id).textContent;
      link.href='#'+section.id;link.textContent=prefix+' · '+title;
    }
    if(focus){
      const heading=chosen.querySelector('h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
      const top=innerWidth<=800 ? menu : document.querySelector('.visual-mast');
      top.scrollIntoView({block:'start'});
    }
  }
  document.body.classList.add('viz-ready');
  footer.hidden=false;render(false);
  window.addEventListener('hashchange',()=>render(true));
  menu.addEventListener('click',e=>{
    const a=e.target.closest('a');if(a && a.hash===location.hash)render(true);
  });
})();

'use strict';

(() => {
  const stages = document.querySelectorAll('[data-station]');
  const panel = document.querySelector('#station-view');
  const fix = document.querySelector('#repair-export');
  const status = document.querySelector('#trace-status');
  let files, repaired = false, stage = 'records';

  function element(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  }
  function table(labels, rows) {
    const t = element('table');
    const heading = t.createTHead().insertRow();
    for (const label of labels) {
      const th = element('th', '', label);
      th.scope = 'col'; heading.append(th);
    }
    const body = t.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      for (const cell of row) tr.insertCell().textContent = cell;
    }
    const wrap = element('div', 'scroll-table'); wrap.append(t); return wrap;
  }
  function tool(name, ...content) {
    const box = element('div', 'tool');
    box.append(element('div', 'tool-bar', name), ...content); return box;
  }
  function pair(...boxes) {
    const grid = element('div','comparison-panes');grid.append(...boxes);return grid;
  }
  function annotation(s) { return element('p','annotation',s); }
  function code(s) {return element('pre','code',s);}
  function link(path, text) {
    const a = element('a','spec-link',text);
    a.href='assets/visual-lab/'+path;return a;
  }
  function render(){
    const {source,dashboard,original,corrected}=files;
    const exp=repaired ? corrected : original;
    const op=repaired ? '<' : '<=';
    const exportFile=repaired ? 'fixed-export' : 'export';
    document.querySelector('#dash-number').textContent=dashboard.total;
    document.querySelector('#export-number').textContent=exp.total;
    stages.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.station===stage)));
    fix.setAttribute('aria-pressed',String(repaired));
    fix.textContent=repaired ? 'Show the original mistake' : 'Try the corrected export';
    if(stage==='records'){
      panel.replaceChildren(tool('Database viewer / daily_clicks',table(['row_id','day','clicks'],source.map(r=>[r.row_id,r.day,r.clicks]))),annotation('Start with the dates. The two April rows add to 12. May 1 has three clicks in the same database. Both versions start here.'));
    } else if(stage==='code'){
      const rule=element('div','rule-lines');
      const line=element('div','active-rule');
      line.append(document.createTextNode("export = report(db, '"), element('mark','',op),document.createTextNode("')"));
      rule.append(element('div','',"dashboard = report(db, '<')"),line);
      panel.replaceChildren(tool('Code editor / make_reports.py',rule),annotation(repaired ? 'Both calls now ask for days before May 1. The corrected file uses the same rule as the dashboard.' : 'Here is the first split. Read < as “before” and <= as “on or before.” The spreadsheet’s extra equals sign admits May 1.'),link('make_reports.py','Open the Python file'));
    } else if(stage==='query'){
      const result=(name,data,cmp)=>tool(name,code("WHERE client_id = 'C17'\nAND day >= '2026-04-01'\nAND day "+cmp+" '2026-05-01'"),table(['Day returned','Clicks'],data.rows.map(r=>[r.day,r.clicks])));
      panel.replaceChildren(pair(result('Dashboard / SQL filter',dashboard,'<'),result('Spreadsheet / SQL filter',exp,op)),annotation(repaired ? 'Each filter now returns the same two days.' : 'Read down the spreadsheet results. May 1 appears here before anything is drawn on the screen.'));
    } else if(stage==='reply'){
      const response=(name,data)=>tool('Network / '+name+'.json', code(JSON.stringify(data,null,2)),link(name+'.json','Open the actual reply'));
      panel.replaceChildren(pair(response('dashboard',dashboard),response(exportFile,exp)),annotation('The reply is the data the browser received. Find the total at the bottom of each response. It is already calculated when it reaches the page.'));
    } else {
      const card=element('div','dashboard-result');
      card.append(element('span','','April search clicks'),element('strong','',dashboard.total));
      const download=link(exportFile+'.csv','Open these spreadsheet rows as a CSV');download.download='';
      panel.replaceChildren(pair(tool('Reporting dashboard / April',card),tool('Spreadsheet / '+exportFile+'.csv',table(['Day','Clicks'],[...exp.rows.map(r=>[r.day,r.clicks]),['Total',exp.total]]),download)),annotation(repaired ? 'The screen and download now agree with your hand count of 12.' : 'The spreadsheet displays 15 because its earlier query selected a different set of days. Changing the number on this screen alone would leave the incorrect row in the download.'));
    }
  }
  stages.forEach(b=>b.addEventListener('click',()=>{if(!files)return;stage=b.dataset.station;render();}));
  fix.addEventListener('click',()=>{
    repaired=!repaired;render();
    status.textContent=repaired?'Correction applied in this example. The May 1 row drops out of the export. The stored records stay the same.':'Original example restored. The export includes May 1 again.';
  });
  async function load(){
    const names=['source-rows','dashboard','export','fixed-export'];
    try {
      const [source,dashboard,original,corrected]=await Promise.all(names.map(async name=>{
        const r=await fetch('assets/visual-lab/'+name+'.json');
        if(!r.ok)throw Error('Could not load example');
        return r.json();
      }));
      files={source,dashboard,original,corrected};render();fix.disabled=false;
    } catch {
      stages.forEach(b=>b.disabled=true);
      status.textContent='The saved replies could not load. The practice download below contains the database, code and results.';
    }
  }
  load();
})();

(() => {
  "use strict";

  const entries = [
    { row_id: "D701", client_id: "C17", day: "2026-04-01", clicks: 5, prior_clicks: 0 },
    { row_id: "D702", client_id: "C17", day: "2026-04-30", clicks: 7, prior_clicks: null },
    { row_id: "D703", client_id: "C17", day: "2026-05-01", clicks: 3, prior_clicks: 2 }
  ];
  const clients = [
    { client_id: "C17", site: "atelier.example" },
    { client_id: "C28", site: "harbor.example" }
  ];
  const reports = [
    { report_id: "R42", client_id: "C17" },
    { report_id: "R43", client_id: "C17" },
    { report_id: "R61", client_id: "C28" }
  ];
  const fields = {
    row_id: { type: "text", meaning: "A permanent identifier for one stored row. [PK] means primary key. The database requires a distinct value in every row." },
    client_id: { type: "text", meaning: "The ID of the client who owns the record. The same ID can appear on several dates." },
    day: { type: "date", meaning: "The date these clicks belong to, written as year, month and day." },
    clicks: { type: "integer", meaning: "The recorded Search Console clicks for this client on this day. An integer stores a whole number." },
    prior_clicks: { type: "integer", meaning: "The reporting team's optional comparison count from a year earlier. An integer stores a whole number. NULL means the comparison value is missing." }
  };

  function inspectTable(section) {
    const readout = section.querySelector("[data-daily-result]");
    const rows = Array.from(section.querySelectorAll("tr[data-daily-id]"));
    const buttons = Array.from(section.querySelectorAll("[aria-pressed]"));

    function inspect(kind, fieldName, rowId) {
      const entry = entries.find(item => item.row_id === rowId);
      const field = fields[fieldName];
      for (const button of buttons) {
        const sameRow = button.closest("tr[data-daily-id]")?.dataset.dailyId === rowId;
        const selected = (kind === "column" && button.dataset.cellColumn === fieldName)
          || (kind === "row" && button.dataset.dailyRow === rowId)
          || (kind === "cell" && sameRow && button.dataset.cellField === fieldName);
        button.setAttribute("aria-pressed", String(selected));
      }
      for (const row of rows) {
        const sameRow = row.dataset.dailyId === rowId;
        row.toggleAttribute("data-match", kind === "row" && sameRow);
        for (const button of row.querySelectorAll("[data-cell-field]")) {
          const highlight = button.dataset.cellField === fieldName && (kind === "column" || sameRow);
          button.closest("td").toggleAttribute("data-match", highlight);
        }
      }
      if (kind === "row") {
        readout.textContent = "One row, " + entry.row_id + ". Read across: client " + entry.client_id + ", date " + entry.day + ", " + entry.clicks + " clicks. Each value belongs to this one dated record.";
      } else if (kind === "column") {
        readout.textContent = "Column " + fieldName + " · " + field.type + ". " + field.meaning + " Read down this column to compare the same fact across dates.";
      } else {
        const value = entry[fieldName];
        let explanation = field.meaning;
        if (fieldName === "prior_clicks" && value === null) {
          explanation = "No comparison count was stored for this date. Counting it as zero would turn missing evidence into a claim about traffic.";
        } else if (fieldName === "prior_clicks" && value === 0) {
          explanation = "The prior-year comparison was measured and recorded as zero. The current day's clicks are in the neighboring clicks column.";
        }
        readout.textContent = "Row " + entry.row_id + " · " + fieldName + " · " + field.type + ". Stored value: " + (value === null ? "NULL" : value) + ". " + explanation;
      }
    }

    section.addEventListener("click", event => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.inspectPreset) {
        inspect("cell", "prior_clicks", button.dataset.inspectPreset);
      } else if (button.dataset.dailyRow) {
        inspect("row", undefined, button.dataset.dailyRow);
      } else if (button.dataset.cellColumn) {
        inspect("column", button.dataset.cellColumn);
      } else if (button.dataset.cellField) {
        inspect("cell", button.dataset.cellField, button.closest("[data-daily-id]").dataset.dailyId);
      }
    });
    inspect("cell", "clicks", "D702");
  }

  function traceKeys(section) {
    const readout = section.querySelector("[data-key-result]");
    const buttons = Array.from(section.querySelectorAll("[data-follow-client]"));
    section.addEventListener("click", event => {
      const button = event.target.closest("[data-follow-client]");
      if (!button) return;
      const id = button.dataset.followClient;
      const client = clients.find(item => item.client_id === id);
      const matchingReports = reports.filter(report => report.client_id === id);
      for (const item of buttons) {
        const match = item.dataset.followClient === id;
        item.setAttribute("aria-pressed", String(item === button));
        item.closest("tr").toggleAttribute("data-match", match);
        item.style.fontWeight = match ? "bold" : "";
      }
      const origin = button.dataset.fromReport ? "Report " + button.dataset.fromReport + " points to " : "Client ";
      readout.textContent = origin + id + " at " + client.site + ". Matching " + (matchingReports.length === 1 ? "report: " : "reports: ") + matchingReports.map(report => report.report_id).join(", ") + ". Each points back to the same client row.";
    });
  }

  function runQueries(section) {
    const queryText = section.querySelector("[data-query-sql]");
    const head = section.querySelector("[data-query-head]");
    const body = section.querySelector("[data-query-rows]");
    const count = section.querySelector("[data-query-count]");
    const readout = section.querySelector("[data-query-result]");
    const buttons = Array.from(section.querySelectorAll("[data-run-query]"));
    for (const button of buttons) {
      button.addEventListener("click", () => {
        const mode = button.dataset.runQuery;
        const joined = mode === "joined";
        const upperDay = mode === "may" ? "2026-05-02" : "2026-05-01";
        const dates = entries.filter(entry => entry.client_id === "C17" && entry.day >= "2026-04-01" && entry.day < upperDay);
        const rows = joined
          ? dates.flatMap(entry => reports
            .filter(report => report.client_id === entry.client_id)
            .map(report => ({ ...entry, report_id: report.report_id })))
          : dates;
        const names = ["row_id", "day", "clicks"];
        if (joined) names.push("report_id");
        const lines = [
          "SELECT d.row_id, d.day, d.clicks" + (joined ? ", r.report_id" : ""),
          "FROM daily_clicks AS d"
        ];
        if (joined) lines.push("JOIN reports AS r ON r.client_id = d.client_id");
        lines.push("WHERE d.client_id = 'C17'", "  AND d.day >= '2026-04-01'", "  AND d.day < '" + upperDay + "'", "ORDER BY d.day, d.row_id" + (joined ? ", r.report_id;" : ";"));
        queryText.textContent = lines.join("\n");
        head.replaceChildren(...names.map(name => {
          const column = document.createElement("th");
          column.scope = "col";
          column.textContent = name;
          return column;
        }));
        body.replaceChildren(...rows.map(item => {
          const tr = document.createElement("tr");
          for (const name of names) {
            const td = document.createElement("td");
            td.textContent = item[name];
            tr.append(td);
          }
          return tr;
        }));
        count.textContent = rows.length + " rows";
        for (const option of buttons) option.setAttribute("aria-pressed", String(option === button));
        const total = rows.reduce((sum, row) => sum + row.clicks, 0);
        const meaning = joined
          ? "Each April row matched both R42 and R43 because both reports belong to C17. Adding 5 + 5 + 7 + 7 counts the same clicks twice. The two original daily records still total 12."
          : mode === "may"
            ? "The end boundary moved to May 2, so May 1 is now included. That extra row adds 3 clicks to April's 12."
            : "April 1 contributes 5 and April 30 contributes 7. The less-than sign before May 1 keeps the next month out.";
        readout.textContent = total + " clicks from " + rows.length + " rows. " + meaning;
      });
    }
  }

  function initialize() {
    const table = document.getElementById("tables");
    const keys = document.getElementById("keys");
    const queries = document.getElementById("queries");
    if (table) inspectTable(table);
    if (keys) traceKeys(keys);
    if (queries) runQueries(queries);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();

(function () {
  "use strict";

  const rows = [
    { day: "2026-04-01", clicks: 5 },
    { day: "2026-04-30", clicks: 7 },
    { day: "2026-05-01", clicks: 3 }
  ];
  const aprilStart = "2026-04-01";
  const mayStart = "2026-05-01";

  function monthlyClicks(entries, start, next) {
    let total = 0;
    for (const row of entries) {
      if (start <= row.day && row.day < next) {
        total += row.clicks;
      }
    }
    return total;
  }

  function exportClicks(entries, start, next) {
    let total = 0;
    for (const row of entries) {
      const inMonth = start <= row.day && row.day <= next;
      if (inMonth) total += row.clicks;
    }
    return total;
  }

  const sharedLines = [
    "export function monthlyClicks(rows, start, next) {",
    "  let total = 0;",
    "  for (const row of rows) {",
    "    if (start <= row.day && row.day < next) {",
    "      total += row.clicks;",
    "    }",
    "  }",
    "  return total;",
    "}"
  ];

  function pdfLines(inclusive) {
    const comparison = inclusive ? "<=" : "<";
    return [
      "function exportClicks(rows, start, next) {",
      "  let total = 0;",
      "  for (const row of rows) {",
      "    const inMonth = start <= row.day && row.day " + comparison + " next;",
      "    if (inMonth) total += row.clicks;",
      "  }",
      "  return total;",
      "}"
    ];
  }

  function numberLines(lines) {
    return lines.map((line, index) => String(index + 1).padStart(2) + "  " + line).join("\n");
  }

  function initFiles(root) {
    const aprilCount = monthlyClicks(rows, aprilStart, mayStart);
    const exportCount = exportClicks(rows, aprilStart, mayStart);
    const files = {
      monthly: {
        path: "reports/monthly.js",
        lines: sharedLines,
        note: "Line 4 includes the first day and stops just before the next month starts. For April, next means May 1.",
        result: "The shared calculation receives the three C17 rows and returns 5 + 7 = " + aprilCount + " for April. Open a caller to see who uses it.",
        refs: [["dashboard", "Caller in dashboard.js"], ["review", "Caller in check.js"]]
      },
      dashboard: {
        path: "screens/dashboard.js",
        lines: [
          'import { monthlyClicks } from "../reports/monthly.js";',
          "",
          "export function dashboardValue(clientRows, start, next) {",
          "  return monthlyClicks(clientRows, start, next);",
          "}"
        ],
        note: "The import on line 1 names the file that owns the rule. Line 4 calls it with the client’s rows and date range.",
        result: "For C17, the dashboard shows " + aprilCount + " clicks. Follow the function on line 4 or open the PDF file to compare.",
        refs: [["monthly", "Open monthlyClicks definition"]]
      },
      pdf: {
        path: "exports/pdf.js",
        lines: pdfLines(true).map((line, index) => index === 0 ? "export " + line : line),
        note: "Line 4 uses <= next. The equal sign includes the boundary itself. This file contains its own rule and imports no calculation from reports/monthly.js.",
        result: "For C17, April’s PDF adds the 3 clicks on May 1. Its " + exportCount + " disagrees with the dashboard’s " + aprilCount + ". A search for callers of monthlyClicks missed this copy.",
        refs: []
      },
      review: {
        path: "reviews/check.js",
        lines: [
          'import { monthlyClicks } from "../reports/monthly.js";',
          "",
          "export function reviewTotal(clientRows, start, next) {",
          "  return monthlyClicks(clientRows, start, next);",
          "}"
        ],
        note: "The review screen calls monthlyClicks directly. A change to that shared rule affects both this review and the dashboard.",
        result: "The review returns " + aprilCount + " clicks because it calls the same function as the dashboard. Agreement between these two screens still leaves the separate PDF rule to investigate.",
        refs: [["monthly", "Open monthlyClicks definition"]]
      },
      rows: {
        path: "fixtures/c17.json",
        lines: ["["].concat(rows.map((row, i) => "  " + JSON.stringify(row) + (i < rows.length - 1 ? "," : "")), ["]"]),
        note: "This fixture is a small file of invented inputs. Each object records Search Console clicks for a single C17 reporting date.",
        result: "Add only the two April values by hand: 5 + 7 = " + aprilCount + ". That gives you an independent expectation to compare with both screens.",
        refs: []
      }
    };

    function openFile(key) {
      const file = files[key];
      root.querySelector("[data-file-path]").textContent = file.path;
      root.querySelector("[data-file-code]").textContent = numberLines(file.lines);
      root.querySelector("[data-file-note]").textContent = file.note;
      root.querySelector("[data-file-result]").textContent = file.result;
      root.querySelectorAll("[data-file]").forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.file === key));
      });
      const references = root.querySelector("[data-file-refs]");
      references.replaceChildren();
      if (file.refs.length === 0) {
        references.textContent = key === "pdf" ? "No call to monthlyClicks in this file." : "Data file. It defines no function for another file to call.";
      }
      for (const [target, label] of file.refs) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.openFile = target;
        button.textContent = label;
        references.appendChild(button);
      }
    }

    root.addEventListener("click", event => {
      const target = event.target.closest("button[data-file], button[data-open-file]");
      if (!target || !root.contains(target)) return;
      const fromReference = target.hasAttribute("data-open-file");
      const key = fromReference ? target.dataset.openFile : target.dataset.file;
      openFile(key);
      if (fromReference) root.querySelector('[data-file="' + key + '"]').focus();
    });
    openFile("monthly");
  }

  // Yield before each executable statement so Scope and the next-line marker agree.
  function* traceExport(entries, start, next, inclusive) {
    yield { line: 2 };
    let total = 0;
    yield { line: 3, total };
    for (const row of entries) {
      yield { line: 4, total, row };
      const inMonth = start <= row.day && (inclusive ? row.day <= next : row.day < next);
      yield { line: 5, total, row, inMonth };
      if (inMonth) total += row.clicks;
      yield { line: 3, total };
    }
    yield { line: 7, total };
    return total;
  }

  function initDebugger(root) {
    const inclusiveRule = () => root.querySelector("[data-debug-rule]:checked").value === "inclusive";
    const output = root.querySelector("[data-debug-code]");
    const scope = root.querySelector("[data-debug-scope]");
    const message = root.querySelector("[data-debug-result]");
    const next = root.querySelector("[data-debug-next]");
    let execution;
    let position;

    function draw() {
      const complete = position.done;
      const frame = complete ? { line: 0, total: position.value } : position.value;
      const lines = pdfLines(inclusiveRule());
      output.replaceChildren();
      lines.forEach((line, index) => {
        const active = frame.line === index + 1;
        const node = document.createElement(active ? "mark" : "span");
        node.textContent = (active ? "→ " : "  ") + (index + 1) + "  " + line;
        output.appendChild(node);
        if (index < lines.length - 1) output.appendChild(document.createTextNode("\n"));
      });
      next.disabled = complete;
      root.querySelector("[data-debug-state]").textContent = complete ? "Function returned" : "Paused before line " + frame.line;
      if (complete) {
        scope.textContent = "Return value   " + frame.total + " clicks\nLocal scope    function has finished";
        message.textContent = "The function returned " + frame.total + " clicks. " + (inclusiveRule() ? "The PDF included all three rows. Switch the rule and jump to May 1 to see where its answer changes." : "The revised check counted April's 5 and 7. May 1 stayed outside the range.");
        return;
      }
      scope.textContent = 'start   "' + aprilStart + '"\nnext    "' + mayStart + '"\nrow     ' +
        (frame.row ? JSON.stringify(frame.row) : "(no current row)") + "\ninMonth " +
        (frame.inMonth === undefined ? "(not evaluated)" : frame.inMonth) + "\ntotal   " +
        (frame.total === undefined ? "(not initialized)" : frame.total);
      if (frame.line === 2) message.textContent = "Paused before the total is initialized. Step once to execute the highlighted line and see its effect in Scope.";
      if (frame.line === 3) message.textContent = "The total is " + frame.total + ". The loop will look for the next row. After the last row it moves to return.";
      if (frame.line === 4) message.textContent = "The current row has " + frame.row.clicks + " clicks on " + frame.row.day + ". Step once to see whether the date test accepts it.";
      if (frame.line === 5) message.textContent = "For " + frame.row.day + ", inMonth is " + frame.inMonth + ". The next line will " + (frame.inMonth ? "add " + frame.row.clicks + " to " + frame.total : "leave the total at " + frame.total) + ".";
      if (frame.line === 7) message.textContent = "The loop has finished with " + frame.total + " clicks. Step once to return that value to the PDF exporter.";
    }

    function reset() {
      execution = traceExport(rows, aprilStart, mayStart, inclusiveRule());
      position = execution.next();
    }
    function restart() { reset(); draw(); }
    root.querySelectorAll("[data-debug-rule]").forEach(choice => choice.addEventListener("change", restart));
    root.querySelector("[data-debug-reset]").addEventListener("click", restart);
    next.addEventListener("click", () => {
      if (!position.done) position = execution.next();
      draw();
    });
    root.querySelector("[data-debug-may]").addEventListener("click", () => {
      reset();
      while (!position.done && !(position.value.line === 4 && position.value.row.day === mayStart)) {
        position = execution.next();
      }
      draw();
    });
    restart();
  }

  function initVersions(root) {
    const code = root.querySelector("[data-version-code]");
    const schema = root.querySelector("[data-version-schema]");
    const before = root.querySelector("[data-version-back]");
    const after = root.querySelector("[data-version-next]");
    const oldReport = ["R42", "C17", "2026-04", monthlyClicks(rows, aprilStart, mayStart)];
    const newReport = ["R43", "C17", "2026-05", monthlyClicks(rows, mayStart, "2026-06-01"), "gsc_clicks"];
    const stages = [
      {
        label: "Before the migration", sql: "SELECT id, client, month, total\nFROM saved_reports;",
        result: "R42 was saved for April. The earlier database stored the number 12 with no field identifying the measure.",
        records: [oldReport]
      },
      {
        label: "Field added", sql: "ALTER TABLE saved_reports\nADD COLUMN metric text;",
        result: "R42 still exists and its total is still 12. NULL means the new metric field has no recorded value. No historical meaning has been assumed.",
        records: [oldReport.concat(["NULL"])]
      },
      {
        label: "Old record identified", sql: "UPDATE saved_reports\nSET metric = 'gsc_clicks'\nWHERE id = 'R42' AND metric IS NULL;",
        result: "In this example, R42's original archived report explicitly labels the 12 as Search Console clicks. Only that verified record is marked. A real migration would keep unresolved records visible for review.",
        records: [oldReport.concat(["gsc_clicks"])]
      },
      {
        label: "New report saved", sql: "INSERT INTO saved_reports\n  (id, client, month, total, metric)\nVALUES\n  ('R43', 'C17', '2026-05', 3, 'gsc_clicks');",
        result: "The previous report R42 still reads 12 April clicks. A new report R43 saves 3 May clicks with its measure at creation. A reviewer can match each ID and amount to its source.",
        records: [oldReport.concat(["gsc_clicks"]), newReport]
      }
    ];
    let index = 0;

    function makeRow(values, heading) {
      const row = document.createElement("tr");
      for (const value of values) {
        const cell = document.createElement(heading ? "th" : "td");
        if (heading) cell.scope = "col";
        cell.textContent = value;
        row.appendChild(cell);
      }
      return row;
    }
    function renderStage() {
      const stage = stages[index];
      const columns = ["id", "client", "month", "total"];
      if (index > 0) columns.push("metric");
      root.querySelector("[data-version-head]").replaceChildren(makeRow(columns, true));
      root.querySelector("[data-version-body]").replaceChildren(...stage.records.map(values => makeRow(values, false)));
      root.querySelector("[data-version-stage-label]").textContent = stage.label;
      root.querySelector("[data-version-sql]").textContent = stage.sql;
      root.querySelector("[data-version-schema-result]").textContent = "Stage " + (index + 1) + " of 4. " + stage.result;
      before.disabled = index === 0;
      after.disabled = index === stages.length - 1;
    }
    root.querySelectorAll("[data-version-view]").forEach(button => {
      button.addEventListener("click", () => {
        const showCode = button.dataset.versionView === "code";
        code.hidden = !showCode;
        schema.hidden = showCode;
        root.querySelectorAll("[data-version-view]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
      });
    });
    before.addEventListener("click", () => { if (index > 0) index--; renderStage(); });
    after.addEventListener("click", () => { if (index < stages.length - 1) index++; renderStage(); });
    root.querySelector("[data-version-test]").addEventListener("click", () => {
      const first = exportClicks(rows, aprilStart, mayStart);
      const second = monthlyClicks(rows, aprilStart, mayStart);
      root.querySelector("[data-version-test-result]").textContent = "Same three inputs. Version 1 returned " + first + " clicks. Version 2 returned " + second + " clicks. The difference of " + (first - second) + " matches the May 1 row.";
    });
    renderStage();
  }

  function initNetwork(root) {
    const months = {
      "2026-04": { name: "April", start: aprilStart, next: mayStart },
      "2026-05": { name: "May", start: mayStart, next: "2026-06-01" }
    };
    const body = root.querySelector("[data-network-log]");
    const requests = [];
    let nextId = 0;

    function inspect(request) {
      const month = months[request.month];
      const path = "/api/reports/clicks";
      const query = "client=C17&from=" + month.start + "&before=" + month.next;
      root.querySelector("[data-network-headers]").textContent = "GET " + path + "?" + query + "\n\nQuery parameters\nclient = C17\nfrom   = " + month.start + "\nbefore = " + month.next;
      root.querySelector("[data-network-response]").textContent = JSON.stringify(request.response, null, 2);
      body.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(Number(button.dataset.networkRequest) === request.id)));
      const latest = requests[requests.length - 1];
      const same = latest.id === request.id;
      root.querySelector("[data-network-result]").textContent = month.name + " requested dates from " + month.start + " up to, but excluding, " + month.next + ". This response contains " + request.response.clicks + " clicks. " + (same ? "The current dashboard shows that value." : "You selected an earlier request. The current dashboard is showing " + months[latest.month].name + ", " + latest.response.clicks + " clicks.");
    }
    function recordRequest() {
      const selectedMonth = root.querySelector("[data-network-month]:checked").value;
      const month = months[selectedMonth];
      const response = { client: "C17", month: selectedMonth, clicks: monthlyClicks(rows, month.start, month.next) };
      const request = { id: nextId++, month: selectedMonth, response: response };
      requests.push(request);
      if (requests.length > 5) requests.shift();
      body.replaceChildren();
      requests.forEach(item => {
        const tr = document.createElement("tr");
        const first = document.createElement("td");
        const choice = document.createElement("button");
        choice.type = "button";
        choice.dataset.networkRequest = item.id;
        choice.textContent = "clicks · " + months[item.month].name + " (#" + (item.id + 1) + ")";
        first.appendChild(choice);
        tr.appendChild(first);
        ["GET", "200", "dashboard.js"].forEach(label => {
          const cell = document.createElement("td");
          cell.textContent = label;
          tr.appendChild(cell);
        });
        body.appendChild(tr);
      });
      root.querySelector("[data-network-period]").textContent = month.name + " 2026";
      root.querySelector("[data-network-value]").textContent = response.clicks;
      inspect(request);
    }
    body.addEventListener("click", event => {
      const button = event.target.closest("button[data-network-request]");
      if (!button) return;
      const selected = requests.find(item => item.id === Number(button.dataset.networkRequest));
      if (selected) inspect(selected);
    });
    root.querySelectorAll("[data-network-month]").forEach(choice => choice.addEventListener("change", recordRequest));
    recordRequest();
  }

  function init() {
    const exhibits = { files: initFiles, debugger: initDebugger, versions: initVersions, network: initNetwork };
    for (const [id, mount] of Object.entries(exhibits)) {
      const root = document.getElementById(id);
      if (root) mount(root);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();

(() => {
  'use strict';

  function mount(id, initialize) {
    const section = document.getElementById(id);
    if (!section || section.dataset.opsReady) return;
    section.dataset.opsReady = 'true';

    const read = name => section.querySelector('[data-read="' + name + '"]');
    const button = name => section.querySelector('[data-act="' + name + '"]');
    const show = (name, value) => { read(name).textContent = value; };
    const pressed = (name, value) => { button(name).setAttribute('aria-pressed', String(value)); };
    function logLine(value) {
      const item = document.createElement('li');
      item.textContent = value;
      read('log').appendChild(item);
    }
    const actions = initialize({ section, read, button, show, pressed, logLine });
    section.addEventListener('click', event => {
      const target = event.target.closest('button[data-act]');
      if (!target || target.disabled || !section.contains(target)) return;
      const action = actions[target.dataset.act];
      if (typeof action === 'function') action();
    });
  }

  function initializeExhibits() {
    mount('copies', ({ button, show }) => {
      function reset() {
        show('live', '5');
        show('cache', '5');
        show('live-time', '09:00');
        show('cache-time', '09:00');
        button('import').disabled = false;
        button('refresh').disabled = true;
        show('result', 'All three show 5. The report the client received records what the firm knew at 09:00.');
      }
      return {
        import() {
          show('live', '12');
          show('live-time', '09:05');
          button('import').disabled = true;
          button('refresh').disabled = false;
          show('result', 'The source now has 5 + 7 = 12 April clicks. The dashboard still shows its 09:00 copy. The sent report is also still 5.');
        },
        refresh() {
          show('cache', '12');
          show('cache-time', '09:06');
          button('refresh').disabled = true;
          show('result', 'The refreshed dashboard now shows 12. Version 1 still shows the 5 clicks in its original source data. A revised client report would need its own version.');
        },
        reset
      };
    });

    mount('jobs', ({ read, button, show, logLine }) => {
      // A retry carries the same request key. The delivery store can contain at most one file per key.
      const deliveryFiles = new Map();
      const requestKey = 'APR-C17-PDF';
      function showFiles() {
        show('file', deliveryFiles.size ? deliveryFiles.size + ' file · ' + deliveryFiles.get(requestKey) : '0 files');
      }
      function saveOnce() {
        if (deliveryFiles.has(requestKey)) return false;
        deliveryFiles.set(requestKey, 'april-clicks.pdf');
        return true;
      }
      return {
        run() {
          saveOnce();
          showFiles();
          show('attempts', '1');
          show('state', 'Retry needed');
          logLine('09:15:02 · Worker 1 saved april-clicks.pdf.');
          logLine('09:15:03 · Worker 1 stopped before marking the job complete.');
          button('run').disabled = true;
          button('retry').disabled = false;
          show('result', 'The delivery folder contains one PDF, but the queue has no completion record. Retry with the original request key.');
        },
        retry() {
          const created = saveOnce();
          logLine(created ? '09:16:00 · Worker 2 saved the requested file.' : '09:16:00 · Worker 2 found the file for APR-C17-PDF and reused it.');
          logLine('09:16:01 · Worker 2 recorded completion.');
          show('attempts', '2');
          show('state', 'Complete');
          showFiles();
          button('retry').disabled = true;
          show('result', 'Two worker attempts handled one request. The same delivery file remains in the folder and the queue now records completion.');
        },
        reset() {
          deliveryFiles.clear();
          showFiles();
          show('attempts', '0');
          show('state', 'Waiting');
          read('log').replaceChildren();
          logLine('09:15:00 · The export request entered the queue.');
          button('run').disabled = false;
          button('retry').disabled = true;
          show('result', 'One job is waiting. A queued request and a finished client file are two different records.');
        }
      };
    });

    mount('access', ({ read, show, pressed, logLine }) => {
      let role = 'viewer';
      let title = 'April traffic';
      const newTitle = 'April search clicks';
      function choose(next) {
        role = next;
        pressed('viewer', role === 'viewer');
        pressed('editor', role === 'editor');
        show('who', role === 'viewer' ? 'Ari · report viewer' : 'Jo · report editor');
        show('decision', 'Server · Reading this report is allowed. No edit requested in this session.');
        show('result', 'Both accounts can open this address. Request the edit to see the server decision for the selected account.');
      }
      return {
        viewer() { choose('viewer'); },
        editor() { choose('editor'); },
        save() {
          if (role === 'viewer') {
            show('decision', 'Server · 403 Forbidden · This account may read, but cannot edit this report.');
            show('result', 'The server denied Ari’s edit. The saved title and the record of saved changes stay as they were.');
            return;
          }
          if (title === newTitle) {
            show('decision', 'Server · 200 OK · The requested title is already saved.');
            show('result', 'Jo has permission. The requested title already matches the saved title, so there is no second title change.');
            return;
          }
          show('decision', 'Server · 200 OK · Editor permission confirmed for C17. Title saved.');
          read('log').replaceChildren();
          logLine('May 2, 2026 · 10:25 Eastern · Jo changed “' + title + '” to “' + newTitle + '”.');
          title = newTitle;
          show('title', title);
          show('result', 'The server accepted Jo’s edit. The saved report and dated change record both show what happened.');
        },
        reset() {
          title = 'April traffic';
          show('title', title);
          read('log').replaceChildren();
          logLine('No edits in this exercise.');
          choose('viewer');
          show('decision', 'Server · Reading this report is allowed. No edit requested.');
          show('result', 'Ari can read this report. Try the edit to see where permission is enforced.');
        }
      };
    });

    mount('trace', ({ section, button, show, pressed }) => {
      let filtered = false;
      const steps = {
        permission: 'Checking permission took 0.5 seconds, one eighth of the total. The click records had not yet been requested.',
        data: 'Reading click records took 3 of the 4 seconds, or 75%. This trace tells you where to investigate. It does not yet establish why the read was slow.',
        send: 'Preparing and sending the report took 0.5 seconds, one eighth of the total. The click records were already available.'
      };
      function select(step) {
        Object.keys(steps).forEach(name => pressed(name, name === step));
        show('result', steps[step]);
      }
      return {
        filter() {
          filtered = !filtered;
          section.querySelector('[data-other]').hidden = filtered;
          pressed('filter', filtered);
          button('filter').textContent = filtered ? 'Show all log entries' : 'Show only RQ-17 in the log';
          show('result', filtered ? 'Only RQ-17 is visible. The click read started at 10:20:00.500 and ended at 10:20:03.500.' : 'The other user’s settings request is visible again. The timing bars still belong only to RQ-17.');
        },
        permission() { select('permission'); },
        data() { select('data'); },
        send() { select('send'); }
      };
    });

    mount('tests', ({ section, show, pressed }) => {
      const source = Array.from(section.querySelectorAll('[data-date]'), row => ({
        date: row.dataset.date,
        clicks: Number(row.dataset.clicks)
      }));
      const cases = [
        { month: 'april', start: '2026-04-01', end: '2026-05-01', expected: 12 },
        { month: 'may', start: '2026-05-01', end: '2026-06-01', expected: 3 }
      ];
      function run(fixed) {
        for (const test of cases) {
          const matching = source.filter(row => row.date >= test.start && (fixed ? row.date < test.end : row.date <= test.end));
          const total = matching.reduce((sum, row) => sum + row.clicks, 0);
          show(test.month, total);
          show(test.month + '-state', total === test.expected ? 'PASS' : 'FAIL');
        }
        pressed('old', !fixed);
        pressed('fixed', fixed);
        show('rule', fixed ? 'Corrected rule · Stop before the first day of the next month.' : 'Old rule · Include the first day of the next month.');
        show('result', fixed ? 'April now returns 5 + 7 = 12. May still returns 3. Both match the original hand counts on these three records.' : 'The old report counts May 1 twice, once in April and once in May. Looking at May alone would miss the error.');
      }
      run(false);
      return { old() { run(false); }, fixed() { run(true); } };
    });

    mount('recovery', ({ button, show }) => ({
      records() {
        show('db', 'Recovered C17 · April 2026 · 12 clicks.');
        show('pdf', 'Missing file. The restored report link cannot open.');
        show('receipt', 'Drill DR-07 · 10:30 Eastern · Incomplete · 1 of 2 checks passed.');
        button('records').disabled = true;
        button('files').disabled = false;
        show('result', 'The database record is readable, but opening its attachment fails. Restore the matching file from document storage in this practice workspace.');
      },
      files() {
        show('pdf', 'Opened april-clicks.pdf from the restored record. C17 · April · 12 clicks.');
        show('receipt', 'Drill DR-07 · 10:34 Eastern · Verified · 2 of 2 checks passed.');
        button('files').disabled = true;
        show('result', 'The operator opened the PDF from the restored report and matched its client, month and click total. This verifies the selected record and attachment for this recovery point.');
      },
      reset() {
        show('db', 'Awaiting restore. Expected C17 · April · 12 clicks.');
        show('pdf', 'Awaiting restore. Expected april-clicks.pdf.');
        show('receipt', 'Drill record · No recovery checks passed yet.');
        button('records').disabled = false;
        button('files').disabled = true;
        show('result', 'The backup jobs ran. The recovery exercise has not yet demonstrated that someone can open the report.');
      }
    }));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeExhibits, { once: true });
  } else {
    initializeExhibits();
  }
})();
