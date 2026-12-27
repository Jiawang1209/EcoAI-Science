import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import JSZip from "jszip";
import { repo, releases, site, siteLink } from "../src/frame.mjs";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, "dist");
const content = (file) => readFileSync(file, "utf8");
const read = (name) => content(resolve(dist, name));
const files = readdirSync(dist, { recursive: true }).filter((f) => statSync(resolve(dist, f)).isFile());
const pages = files.filter((f) => f.endsWith(".html"));
const version = content(resolve(root, "VERSION")).trim();

test("READMEs and handbook copy match the pinned website version", () => {
  const label = "v" + version;
  for (const name of ["../README.en.md", "../README.md"]) {
    const heading = content(resolve(root, name)).match(/^# .+$/m)?.[0];
    assert.equal(heading, "# EcoAI-Science " + label, name);
  }
  for (const name of ["index", "start", "quickstart-en", "faq"]) {
    const file = "guide/" + name + ".md";
    const versions = content(resolve(root, file)).match(/v\d+\.\d+\.\d+(?:-[\w.-]+)?/g);
    assert.deepEqual(versions, [label], file);
  }
  assert.ok(read("index.html").includes(`<span>${label}</span>`));
});

test("Generated pages and offline search results show the same documentation version", () => {
  for (const file of [...pages, "assets/search.js"]) {
    const labels = read(file).match(/\bv\d+\.\d+\.\d+(?:-[\w.-]+)?/g) ?? [];
    assert.deepEqual([...new Set(labels)], ["v" + version], file);
  }
});

function checkLink(source, link) {
  if (link.startsWith("https://")) {
    const url = new URL(link);
    assert.equal(url.hostname, "github.com");
    const blob = repo + "/blob/main/";
    if (link.startsWith(blob)) assert.ok(existsSync(resolve(root, "..", decodeURIComponent(link.slice(blob.length).split("#")[0]))), link);
    return;
  }
  assert.ok(!link.startsWith("/") && !link.includes(":"), link);
  const [path, hash] = link.split("#");
  const file = resolve(dist, path ? dirname(source) : "", path || source);
  assert.ok(
    file.startsWith(dist + sep) && existsSync(file) && statSync(file).isFile(),
    source + " -> " + link,
  );
  if (hash) assert.ok(content(file).includes(`id="${hash}"`), source + " -> " + link);
}
test("every chapter is reachable and every generated link has a target", () => {
  const chapters = readdirSync(resolve(root, "guide")).filter((n) => n.endsWith(".md"));
  assert.equal(pages.length, chapters.length + 3);
  for (const name of chapters) assert.ok(pages.includes("guide/" + name.replace(/\.md$/, ".html")));
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes("v" + version), page);
    assert.equal((html.match(/<h1>/g) || []).length, 1, page);
    assert.doesNotMatch(html, /="undefined"|\/Users\/|\/private\/var\/|file:\/\/|127\.0\.0\.1|localhost/);
    const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, page);
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) checkLink(page, link);
    for (const [, file] of html.matchAll(/data-image="([^"]+)"/g))
      checkLink(page, "assets/" + file + ".png");
  }
  assert.ok(read("index.html").includes(releases));
});
test("the static search index contains usable section links", () => {
  const entries = JSON.parse(
    read("assets/search.js")
      .replace(/^window\.guideIndex = /, "")
      .trim()
      .replace(/;$/, ""),
  );
  for (const { url } of entries) checkLink("index.html", "guide/" + url);
  assert.ok(entries.some((e) => e.url.startsWith("team.html#") && e.body.includes("返工")));
  assert.ok(entries.some((e) => e.url.startsWith("quickstart-en.html")));
});
test("both READMEs and handbook links also resolve directly in a checkout", () => {
  const docs = [
    "../README.en.md",
    "../README.md",
    "README.md",
    ...readdirSync(resolve(root, "guide")).map((n) => "guide/" + n),
  ];
  for (const file of docs) {
    const source = resolve(root, file);
    for (const [, link] of content(source).matchAll(/(?:\]\(|<img src=")([^")\s]+)/g)) {
      if (link.startsWith(site)) {
        checkLink("index.html", siteLink(link));
        continue;
      }
      if (link.startsWith("https://")) continue;
      assert.ok(existsSync(resolve(dirname(source), decodeURIComponent(link.split("#")[0]))), file + " -> " + link);
    }
  }
});
test("only intended public files ship with the site and exercise", async () => {
  for (const file of files)
    assert.match(
      file,
      /^(?:[\w-]+\.html|guide\/[\w-]+\.html|assets\/[\w-]+\.(?:png|js|css)|examples\/biomass(?:\.zip|\/(?:plots-[ab]\.csv|mean\.(?:py|R)|reference\/[ab]\.csv|Grassland-biomass\.pdf)))$/,
    );
  const zip = await JSZip.loadAsync(readFileSync(resolve(dist, "examples/biomass.zip")), {
    checkCRC32: true,
  });
  const expected = [
    "README.md",
    "plots-a.csv",
    "plots-b.csv",
    "Grassland-biomass.pdf",
    "mean.py",
    "mean.R",
    "reference/a.csv",
    "reference/b.csv",
  ];
  assert.deepEqual(Object.keys(zip.files).sort(), expected.sort());
  for (const path of expected) {
    assert.deepEqual(
      await zip.file(path).async("nodebuffer"),
      readFileSync(resolve(root, "examples/biomass", path)),
    );
  }
});
test("sample, interactive demonstration and reference outputs agree", () => {
  for (const id of ["a", "b"]) {
    const rows = read("examples/biomass/plots-" + id + ".csv")
      .trim()
      .split(/\r?\n/)
      .slice(1);
    const valid = rows.filter((s) => s !== "NA").map(Number);
    assert.ok(read("index.html").includes(`data-observations="${rows.join(",")}"`));
    const table = read("examples/biomass/reference/" + id + ".csv")
      .trim()
      .split(/\r?\n/)[1]
      .split(",");
    assert.equal(table[0], id.toUpperCase());
    assert.deepEqual(table.slice(1).map(Number), [
      valid.length,
      rows.length - valid.length,
      valid.reduce((a, b) => a + b, 0) / valid.length,
    ]);
  }
});
test("Brand assets, language links and downloads stay with EcoAI", () => {
  assert.equal(repo, "https://github.com/Jiawang1209/EcoAI-Science");
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes("assets/ecoai-mark.png"), page);
    assert.doesNotMatch(html, /DAWN-Science\/(releases|issues)|README\.zh-CN\.md|v1\.1\.20/);
  }
  for (const language of ["zh", "en"]) {
    const html = read("readme-" + language + ".html");
    assert.ok(html.includes('src="assets/ecoai-logo.png"'));
    assert.ok(html.includes('href="' + releases + '"'));
  }
});

test("Both language headers reach the offline home, guide and example pages", () => {
  for (const lang of ["en", "zh"]) {
    const header = read("readme-" + lang + ".html").split("<article>")[1].split("</div>")[0];
    const start = lang === "en" ? "quickstart-en" : "start";
    for (const path of ["index.html", "guide/index.html", "guide/" + start + ".html", "guide/biomass.html"]) {
      assert.ok(header.includes(`href="${path}"`), lang + " -> " + path);
    }
    assert.ok(!header.includes(site));
  }
});

test("Project Pages URLs are local at both document depths and other sites stay external", () => {
  assert.equal(siteLink(site), "index.html");
  assert.equal(siteLink(site + "#team", "../"), "../index.html#team");
  assert.equal(siteLink(site + "guide/team.html#section-1", "../"), "../guide/team.html#section-1");
  assert.equal(siteLink(releases), releases);
  assert.equal(siteLink("https://jiawang1209.github.io/DAWN-Science/"), "https://jiawang1209.github.io/DAWN-Science/");
});
