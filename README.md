# Street Cat Fund

Neighbours who feed street cats agree on one list of cats, then share the neutering bill cat by cat. An entry for the PetFinder.my AI Fur Good hackathon. It is independent and not an official PetFinder.my or SPCA page. **All payments and clinics are simulated.**

中文说明：[README.zh.md](README.zh.md)

## How it works

1. **Cats.** Each feeder adds one photo per cat they know.
2. **Match.** A model in the browser finds cats that may be on two lists and asks up to 7 "same cat?" questions.
3. **Check.** People join, split and correct the groups. Their list always beats the model's.
4. **Fund.** Neighbours give towards the cats. A bank fee and an optional tip for the website are shown separately. The clinic, using its own link, adds an after-surgery photo before a bill is paid, and everyone who gave sees before and after.

English, Bahasa Melayu and 中文.

## Run it

One device, no server:

```
cd app && python3 -m http.server 8000     # then open http://localhost:8000
```

Shared alleys on several phones (Cloudflare Worker + D1, runs locally):

```
cd shared && npm install && npm run db && npm run dev     # then open http://localhost:8787
```

The first visit is about 0.2 MB, the sample alley adds about 1.3 MB, and the recognition model (27 MB) loads only when someone adds their own photo.

## What is where

| Folder | What |
| --- | --- |
| `app/` | The web page. `vision.js` runs the models, `engine.js` groups cats and picks questions |
| `shared/` | Server for shared alleys, its rules and all browser tests |
| `notebook/` | Training and evaluation, from downloading the data to the file the page uses |
| `reid-test/`, `street-photo-test/` | Records of experiments, including outdoor and Malaysian photos. Paths in these scripts are from the machine they ran on |

## Does it work?

Simulated alleys, with cats the model never saw and people wrong one time in ten:

| Way of counting | Average error (cats) | Within 1 cat |
| --- | --- | --- |
| This app, up to 7 questions | 0.56 | 90% |
| Model only, no questions | 0.66 | 87% |
| Assume the usual overlap | 2.02 | 43% |
| Add up the lists | 7.43 | 6% |

On photos from other sources: 80% within 1 cat for 20 outdoor cats, 90% for 33 cats from Malaysia and nearby. Most of the second set were taken on one visit per cat, so it is easier than real life. Details are in the notebook and in `street-photo-test/`.

## Run the notebook

`notebook/street-cat-fund.ipynb` needs the Kaggle dataset [Cat Individual Images](https://www.kaggle.com/datasets/timost1234/cat-individuals) (CC BY 4.0) and internet access for the two open models. Its last full run took about 9 minutes on our Linux machine. No PetFinder.my data is used.

## Tests

With the server running: `cd shared && npm test`. The browser tests need Google Chrome and a global `playwright`.

## Limits

* Not tested with real feeders, or on a whole Malaysian alley photographed by several people.
* Answers in the evaluation are simulated.
* Anyone with an alley's link can see its photos and names. A clinic types its own name; a real launch needs PetFinder.my to approve clinics.

Code is MIT. Models, photos and fonts: [THIRD_PARTY.md](THIRD_PARTY.md).
