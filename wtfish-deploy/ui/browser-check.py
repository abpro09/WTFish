import sys, subprocess, time, os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, urllib.parse, traceback

site = Path(__file__).resolve().parents[2] / "out" / "wtfish"
assert (site / "bank.js").is_file()
errors = []


def run(test):
    server = subprocess.Popen(
        [
            "python",
            "-m",
            "http.server",
            "4198",
            "--directory",
            str(site),
            "--bind",
            "127.0.0.1",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                executable_path=os.getenv("CHROMIUM"),
                args=["--no-sandbox", "--disable-dev-shm-usage", "--no-proxy-server"],
            )
            test(browser)
            browser.close()
            assert not errors, errors
    finally:
        server.terminate()
        server.wait()


root = "http://127.0.0.1:4198/#/"


def setup(browser, w=1280, h=840):
    p = browser.new_page(viewport={"width": w, "height": h})
    p.set_default_timeout(10000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    return p


def btn(p, v):
    p.get_by_role("button", name=v, exact=True).first.click()


def get(p, key="practice"):
    return p.evaluate("k=>JSON.parse(localStorage.getItem('wtfish.'+k+'.v1'))", key)


def solve(p, id):
    p.goto(root + "pyqs?q=" + id)
    btn(p, "Solve")
    p.locator("dialog.solo").wait_for()


def close(p):
    p.locator(".solo header button").first.click()
    p.locator("dialog.solo").wait_for(state="hidden")


def answer(p, v):
    if v in ["A", "B", "C", "D"]:
        p.locator('dialog.solo input[value="' + v + '"]').first.check()
    else:
        p.locator("dialog.solo input[inputmode=decimal]").fill(v)
    btn(p, "Check answer")
    p.locator(".solo-result").wait_for()


def examples(browser):
    p = setup(browser)
    try:
        for id, v, right, match in [
            ("nta26:69112173", "5", "17", "stopped one step early"),
            ("nta26:6911212", "B", "D", "only the real part"),
        ]:
            solve(p, id)
            p.get_by_label("Confidence before checking").select_option("High")
            answer(p, v)
            assert match in p.locator(".diagnosis").inner_text()
            btn(p, "Misread")
            p.locator(".diagnosis summary").first.click()
            assert p.locator(".diagnosis").count() == 1
            p.locator(".diagnosis").first.scroll_into_view_if_needed()
            p.screenshot(path="case-" + v + ".png")
            p.get_by_role("button", name="View solution").first.click()
            p.get_by_text("Show calculation", exact=True).click()
            p.locator(".structured").first.scroll_into_view_if_needed()
            p.screenshot(path="steps-" + v + ".png")
            if v == "5":
                btn(p, "Quick solution")
                assert "2 × 8 + 1" in p.locator(".structured").inner_text()
                btn(p, "Explain from basics")
                assert "subscript" in p.locator(".structured").inner_text()
                btn(p, "Step by step")
            print("Diagnosis and calculation", id)
            btn(p, "Retry")
            assert "1 / " in p.locator(".solo header").inner_text()
            answer(p, right)
            print(p.locator(".solo-result").inner_text())
            assert "Correct" in p.locator(".solo-result").inner_text()
            assert get(p)["journal"]["byId"][id][0]["reason"] == "Misread"
            close(p)
            p.goto(root + "revision")
            p.get_by_label("Mistake filter").select_option("Misread")
            p.get_by_text("History and notes", exact=True).first.click()
            assert "Mastered" not in p.locator(".reef-log").first.inner_text()
            print("Revision", p.locator(".reef-log").first.inner_text()[:330])
            p.goto(root + "insights")
            p.wait_for_timeout(550)
            p.get_by_text("Retries, confidence and mistake causes", exact=True).click()
            figures = p.locator(".evidence .learn-kpis").first.inner_text()
            assert ("0% · 0/1" if v == "5" else "0% · 0/2") in figures
            assert ("100% · 1/1" if v == "5" else "100% · 2/2") in figures
            assert "Recovery rate" in figures
        print("PASS A and B")
    finally:
        p.close()


def test_d(p):
    p.goto(
        root
        + "pyqs?set="
        + urllib.parse.quote(json.dumps(["nta26:69112173", "nta26:6911212"]))
        + "&minutes=6"
    )
    btn(p, "Preview challenge")
    btn(p, "Start test")
    for n in range(2):
        assert not p.locator(".diagnosis,.worked,.lesson-hint,.solo-result").count()
        if p.locator("main input[inputmode=decimal]").count():
            p.locator("main input[inputmode=decimal]").fill("5")
            p.get_by_label("Confidence before checking").select_option("High")
        else:
            p.locator("input[value=B]").first.check()
        btn(p, "Save & Next" if n else "Mark for Review & Next")
    assert "Key 17" not in p.locator("body").inner_text()
    btn(p, "Submit Test")
    btn(p, "Submit and view score")
    p.locator(".wt-review").wait_for()
    if p.locator("dialog.wt-reminder[open]").count():
        btn(p, "Close recommendation")
    h = get(p, "chapter")["history"][0]
    assert h["score"] == -2 and h["result"]["responses"]["0"]["review"]
    print("Original score", h["score"])
    p.locator(".wt-answer summary").first.click()
    p.get_by_text("Tag this mistake", exact=True).first.click()
    print(p.locator(".diagnosis").first.inner_text()[:150])
    p.get_by_text("Chapter breakdown and mistake patterns", exact=True).click()
    assert (
        "Hypothetical gain if all were fully correct +10"
        in p.locator("body").inner_text()
    )
    btn(p, "Start recovery · 2 PYQs")
    p.locator("dialog.solo").wait_for()
    answer(p, "17" if p.locator(".solo input[inputmode=decimal]").count() else "D")
    assert get(p, "chapter")["history"][0] == h
    close(p)
    p.goto(root + "progress")
    p.get_by_text("Review mistakes", exact=True).first.wait_for()
    assert "Retry 0" not in p.locator("body").inner_text()
    print(p.locator("body").inner_text().split("Review mistakes")[-1][:310])


def test_c(p):
    solve(p, "nta26:69112173")
    p.locator(".lesson-hint summary").click()
    for i in range(3):
        btn(p, "Next hint")
    answer(p, "17")
    assert "Solved with hints" in p.locator(".solo-result").inner_text()
    close(p)
    p.goto(root + "practice?exam=JEE+Advanced&subject=Physics")
    p.get_by_text("Alternating Current", exact=True).last.click()
    p.locator("dialog.solo").wait_for()
    d = p.locator("dialog.solo")
    btn(d, "Save question")
    btn(d, "Save")
    d.locator(".learn-kit summary").first.click()
    d.locator(".learn-kit textarea").first.fill("Practice checkpoint")
    btn(d, "Rough work")
    pad = d.locator("canvas")
    pad.scroll_into_view_if_needed()
    box = pad.bounding_box()
    p.mouse.move(box["x"] + 8, box["y"] + 9)
    p.mouse.down()
    p.mouse.move(box["x"] + 50, box["y"] + 30)
    p.mouse.up()
    assert p.evaluate(
        "()=>Object.keys(localStorage).some(k=>k.startsWith('wtfish.pad.'))"
    )
    answer(p, "A")
    assert "Correct" in d.locator(".solo-result").inner_text()
    btn(d, "Next from this chapter")
    d.locator("input[value=C]").check()
    p.reload()
    p.get_by_text("Alternating Current", exact=True).last.click()
    d.wait_for()
    assert d.locator("input[value=C]").is_checked()
    btn(d, "Previous")
    assert d.locator(".learn-kit textarea").first.input_value() == "Practice checkpoint"
    btn(d, "Next from this chapter")
    btn(d, "Check answer")
    assert "Incorrect" in d.locator(".solo-result").inner_text()
    assert "Chapter complete" in d.inner_text()
    close(p)
    p.goto(root + "insights")
    p.get_by_text("Retries, confidence and mistake causes", exact=True).click()
    print("Chapter analytics", p.locator(".evidence .learn-kpis").first.inner_text())
    assert "2/3" in p.locator(".evidence .learn-kpis").first.inner_text()


def test_e(p):
    p.goto(root + "progress")
    p.get_by_text("Session history", exact=True).first.wait_for()
    q = "nta26:69112173"
    data = {
        "name": "Study",
        "goal": 3,
        "items": {
            q: {
                "at": 100,
                "value": "5",
                "misses": 1,
                "correct": False,
                "reason": "Misread",
                "future": 9,
            }
        },
        "notes": {q: "old note"},
        "future": {"a": 1},
        "trials": {
            q: [
                {
                    "at": 100,
                    "ok": False,
                    "seconds": 30,
                    "help": False,
                    "reason": "Misread",
                }
            ]
        },
    }
    p.evaluate("v=>localStorage.setItem('wtfish.practice.v1',JSON.stringify(v))", data)
    fixture = {
        "wtfish.theme": "Light",
        "wtfish.resume.v1.review": json.dumps(
            {
                "ids": [q],
                "title": "Prior review",
                "chapter": False,
                "index": 0,
                "drafts": {"0": {"value": "4"}},
            }
        ),
        "wtfish.chapter.v1": json.dumps(
            {
                "history": [
                    {
                        "id": "old",
                        "title": "Stored test",
                        "at": 50,
                        "correct": 0,
                        "incorrect": 1,
                        "skipped": 0,
                        "mistakes": [q],
                        "seen": [q],
                    }
                ]
            }
        ),
        "wtfish.savedQuestions.v1": json.dumps(
            [
                {
                    "question": {
                        "question_value": {"text": "Saved entry"},
                        "bank": {"id": q},
                    },
                    "tag": "old",
                }
            ]
        ),
    }
    p.evaluate(
        "data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem(k,v))",
        fixture,
    )
    for _ in range(2):
        p.reload()
        p.get_by_text("Session history", exact=True).first.wait_for()
        assert data == get(p)
        assert p.evaluate(
            "data=>Object.entries(data).every(([k,v])=>localStorage.getItem(k)===v)",
            fixture,
        )
    solve(p, q)
    answer(p, "17")
    close(p)
    assert get(p)["items"][q]["future"] == 9 and get(p)["future"] == {"a": 1}
    assert not get(p)["journal"]["byId"][q][0]["first"]
    p.goto(root + "progress")
    p.get_by_text("Back up or restore this browser").click()
    with p.expect_download() as f:
        btn(p, "Download full backup")
    copy = f.value.path()
    stored = get(p)
    p.evaluate("()=>localStorage.clear()")  # disposable browser context
    p.locator("input[type=file]").first.set_input_files(copy)
    btn(p, "Restore and reload")
    p.wait_for_timeout(650)
    assert stored == get(p)
    p.reload()
    p.wait_for_timeout(650)
    assert stored == get(p)
    assert p.evaluate(
        "data=>Object.entries(data).every(([k,v])=>localStorage.getItem(k)===v)",
        fixture,
    )


def checks(b):
    failures = []
    for f in [test_d, test_c, test_e, learning_cycle, retention]:
        p = setup(b)
        try:
            f(p)
            print("PASS", f.__name__)
        except Exception as e:
            traceback.print_exc(limit=3)
            failures.append(f.__name__)
            print(p.locator("body").inner_text()[-450:])
        p.close()
    assert not failures, failures


def probe(b):
    p = b.new_page()
    p.set_default_timeout(6000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    bad = []

    def check(r):
        p.wait_for_timeout(180)
        diff = p.evaluate(
            """()=>{let el=document.querySelector('dialog.solo[open]')||document.documentElement;return [el.clientWidth,el.scrollWidth,document.body.scrollWidth]}"""
        )
        if max(diff) - min(diff) > 1:
            print("OVERFLOW", r, diff)
            bad.append((w, r))
            print(
                p.evaluate(
                    """()=>[...document.querySelectorAll('dialog.solo[open] *,.studio *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2&&!e.closest('svg,.fish-zoom,.katex')).slice(0,6).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right])"""
                )
            )

    for r in [
        "",
        "practice",
        "pyqs",
        "revision",
        "insights",
        "planner",
        "formulas",
        "progress",
        "build-test",
        "paper-archive",
    ]:
        p.goto(root + r)
        p.wait_for_timeout(550)
        for w in [320, 360, 375, 390, 412, 768, 1024, 1280, 1366, 1440, 1920]:
            p.set_viewport_size(dict(width=w, height=780))
            check(r)
        print("checked", r)
    for id in [
        "nta26:69112173",
        "nta26:6911212",
        "advanced-2026-p2:5",
        "advanced-2026-p1:13",
        "advanced-2022-p1:16",
        "nta26:6911213",
    ]:
        p.goto(root + "pyqs?q=" + id)
        p.get_by_text("Solve", exact=True).first.click()
        d = p.locator("dialog.solo")
        d.wait_for()
        for w in [320, 360, 375, 390, 412, 768, 1024, 1280, 1366, 1440, 1920]:
            p.set_viewport_size(dict(width=w, height=470 if w == 360 else 760))
            check(id)
        p.set_viewport_size(dict(width=320, height=645))
        if id == "nta26:69112173":
            d.locator("input[inputmode=decimal]").fill("5")
            p.set_viewport_size(dict(width=320, height=360))
            check("keyboard")
            d.get_by_text("Check answer", exact=True).click()
            p.set_viewport_size(dict(width=320, height=700))
            d.locator(".diagnosis summary").first.click()
            check("result")
            p.screenshot(path="mobile-result.png")
        if id == "nta26:6911212":
            d.locator("input[value=B]").check()
            d.get_by_text("Check answer", exact=True).click()
            d.get_by_role("button", name="View solution").click()
            d.get_by_text("Show calculation", exact=True).click()
            check("steps")
            p.screenshot(path="mobile-steps.png")
        if id == "advanced-2026-p2:5":
            assert d.locator("input[type=checkbox]").count() >= 4
            d.locator("input[value=A]").check()
            d.locator("input[value=C]").check()
            d.get_by_text("Check answer", exact=True).click()
            check("multi")
        if id == "nta26:6911213":
            d.get_by_text("Enlarge question scan").click()
            d.get_by_text("Close image").click()
            d.get_by_text("Full screen", exact=True).click()
            d.get_by_text("Exit full screen", exact=True).click()
        d.locator("header button").first.click()
        d.wait_for(state="hidden")
        print("checked", id)
    for zoom in [1.25, 1.5, 2]:
        p.set_viewport_size(dict(width=1280, height=850))
        p.goto(root + "insights")
        p.evaluate("z=>document.documentElement.style.zoom=z", zoom)
        p.wait_for_timeout(350)
        print(
            "CSS magnification",
            zoom,
            p.evaluate(
                "()=>[document.documentElement.clientWidth,document.documentElement.scrollWidth]"
            ),
        )
        assert p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")
    assert not bad, bad
    print("PASS F")


def retention(p):
    from datetime import datetime, timedelta, timezone
    base = datetime(2026, 12, 28, 6, 0, tzinfo=timezone.utc)
    p.clock.set_fixed_time(base)
    original = "nta26:69112173"
    solve(p,original)
    answer(p,"5")
    btn(p,"View solution")
    p.locator(".structured").wait_for()
    p.clock.set_fixed_time(base+timedelta(seconds=30))
    btn(p,"Try a similar question →")
    p.get_by_text("Check answer",exact=True).first.wait_for()
    peer = get(p)["drills"]["Hydrocarbon combustion"]["id"]
    answer(p,{"main:1ldsch1gp":"C","main:lgZ0ZnOGvoPshY5c2Oqdb":"B","main:lsapf7l1":"14"}[peer])
    assert get(p)["journal"]["byId"][peer][0]["independent"]
    close(p)
    for days in (1,4):
        p.clock.set_fixed_time(base+timedelta(days=days,minutes=days))
        solve(p,original)
        answer(p,"17")
        event=get(p)["journal"]["byId"][original][-1]
        assert event["due"] and event["independent"]
        close(p)
        p.goto(root+"revision")
        entry=p.locator(".learn-row").filter(has_text=original).last
        entry.get_by_text("History and notes",exact=True).click()
        assert ("Mastered" in entry.inner_text()) == (days==4)
    print("PASS original miss, independent transfer, two delayed reviews, mastery")


def learning_cycle(p):
    solve(p, "main:lv5gt1ps")
    btn(p, "Couldn’t start")
    p.locator(".lesson-hint[open]").wait_for()
    assert not p.locator(".solo-result,.worked").count()
    for step in range(3):
        btn(p, "Next hint")
    answer(p, "475")
    assert "Celsius" in p.locator(".diagnosis").inner_text()
    assert get(p)["journal"]["byId"]["main:lv5gt1ps"][0]["hints"] == 4
    assert get(p)["journal"]["byId"]["main:lv5gt1ps"][0]["neededStart"]
    btn(p, "View solution")
    btn(p, "Explain from basics")
    assert "calibration" in p.locator(".structured").inner_text()
    close(p)
    solve(p, "advanced-2025-p1:22")
    answer(p, "A")
    assert "1 / 4 marks" in p.locator(".solo-result").inner_text()
    p.get_by_text("Check each choice", exact=True).click()
    assert "B · Missed" in p.locator(".diagnosis").inner_text()
    close(p)
    p.goto(root)
    p.get_by_text("Personalise today’s mix", exact=True).click()
    scope = p.locator("details").filter(has_text="Personalise today’s mix").last
    scope.get_by_role("combobox", name="Subject").select_option("Physics")
    selection=scope.get_by_role("combobox", name="Chapter")
    selection.select_option(index=1)
    selected=selection.input_value()
    launch = scope.get_by_role("button", name="Practise mix")
    p.set_viewport_size({"width":320,"height":690})
    assert launch.bounding_box()["height"] >= 44
    assert p.evaluate("()=>document.documentElement.scrollWidth <= innerWidth")
    launch.click()
    p.set_viewport_size({"width":1280,"height":840})
    p.locator("dialog.solo").wait_for()
    assert selected in p.locator("dialog.solo").inner_text()
    close(p)
    p.goto(root+"formulas?card=Counting+sigma+and+pi+bonds")
    assert "Counting sigma and pi bonds" in p.locator("article.flash").first.inner_text()
    p.goto(root+"progress")
    p.get_by_text("Back up or restore this browser",exact=True).click()
    backup={"version":2,"records":{"wtfish.practice.v1":json.dumps({"items":{},"name":"","goal":5,"notes":{"good":"retain","bad":2}}),"wtfish.pad.v1.bad":"["}}
    p.get_by_label("Import progress",exact=True).set_input_files({"name":"broken.json","mimeType":"application/json","buffer":json.dumps(backup).encode()})
    with p.expect_download() as export:
        btn(p,"Download recovered copy")
    data=json.loads(export.value.path().read_text())
    assert json.loads(data["records"]["wtfish.practice.v1"])["notes"]=={"good":"retain"}
    assert "wtfish.pad.v1.bad" not in data["records"]
    assert get(p)["journal"]["byId"]["main:lv5gt1ps"]
    print("PASS assisted practice, partial credit, filtered session and non-destructive recovery")


def main(b):
    examples(b)
    checks(b)
    probe(b)


if __name__ == "__main__":
    run(main)
