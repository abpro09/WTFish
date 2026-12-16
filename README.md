# [WTFish](https://www.wtfish.site/)

Free JEE Main and JEE Advanced previous-year question practice in a browser. Choose a chapter, sit a timed computer-based test, or revisit saved questions. Progress stays in the browser you use.

## Pick a starting point

- [JEE Main PYQs by year](https://www.wtfish.site/jee-main-pyqs) lists available paper sets and how many questions have keys.
- [JEE Advanced Paper 1 and Paper 2](https://www.wtfish.site/jee-advanced-pyqs) links to each paper separately.
- [Chapter-wise question directory](https://www.wtfish.site/chapter-wise-jee-pyqs) gives subject-wise counts and ideas for focused revision.
- [Free JEE mock tests](https://www.wtfish.site/jee-mock-tests) explains saving answers, scoring and reviewing attempts.
- [Sources and limitations](https://www.wtfish.site/about) describes coverage and how to check a disputed question.

## A 20-minute activity for a study group

Pick a chapter everyone has covered. Each student attempts ten scored questions individually. After the timer ends, have each student explain one mistake without looking at the answer. Use the [printable review sheet](https://www.wtfish.site/jee-mock-tests#review) to record the step to check next time. Try a fresh set two days later. Random sets can differ between students, so compare the reasoning behind errors.

## Local preview

With the study files present, run `node wtfish-deploy/prepare.cjs` and open http://127.0.0.1:4173/. The build verifies the study files and generates the public guides, sitemap and crawler files from the same data. Run `node --test wtfish-deploy/discovery.test.cjs` to check the published output locally.
