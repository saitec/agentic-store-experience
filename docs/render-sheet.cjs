// Renders docs/sheet.html into the README pictures: docs/flow.jpg, day.jpg, screens.jpg, crops.jpg
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 2000, height: 1000 }, deviceScaleFactor: 1 });
  await p.goto("file://" + path.join(__dirname, "sheet.html"));
  await p.evaluate(() => document.fonts.ready);
  for (const id of ["flow", "day", "screens", "crops"]) await p.locator("#" + id).screenshot({ path: path.join(__dirname, `${id}.jpg`), quality: 85, type: "jpeg" });
  await b.close();
})();
