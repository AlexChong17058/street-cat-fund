<p align="center"><img src="docs/images/banner.png" alt="Street Cat Fund: seven cartoon cats in front of a row of Malaysian shophouses" width="100%"></p>

<p align="center">
  <img alt="Contest: AI Fur Good" src="docs/images/badge-contest.svg">
  <img alt="Model runs in the browser" src="docs/images/badge-model.svg">
  <img alt="Languages: English, Malay, Chinese" src="docs/images/badge-languages.svg">
  <a href="LICENSE"><img alt="Code licence: MIT" src="docs/images/badge-licence.svg"></a>
</p>

<p align="center"><b>Neighbours who feed street cats agree on one list of cats, then share the neutering bill cat by cat.</b><br><a href="README.zh.md">中文说明</a></p>

<h3 align="center">🐈 <a href="https://street-cat-fund.pages.dev/">Try it now: street-cat-fund.pages.dev</a></h3>
<p align="center">Tap <b>See an example</b>. No sign-up, and photos you add stay on your device.</p>

> [!NOTE]
> An independent entry for the PetFinder.my AI Fur Good hackathon, not an official PetFinder.my or SPCA page. **All payments and clinics are simulated.**

## See it work

<p align="center"><img src="docs/images/en-walkthrough.gif" alt="A walk through the sample alley, from the home page to a full fund" width="300"></p>

Aunty Lim and Farid feed cats in the same back lane. Some of their cats are the same cat. If nobody notices, they raise money for cats that do not exist. Oyen, the orange cat, points out the look-alikes, and people decide.

## How it works

<table>
  <tr>
    <th width="25%">1. Add cats</th>
    <th width="25%">2. Same cat?</th>
    <th width="25%">3. Check the list</th>
    <th width="25%">4. Share the bill</th>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/images/en-1-home.png" alt="Home page" width="100%"></td>
    <td align="center" valign="top"><img src="docs/images/en-2-question.png" alt="Two cat photos side by side with the buttons Same cat, Different cats and Not sure" width="100%"></td>
    <td align="center" valign="top"><img src="docs/images/en-3-check.png" alt="The list of cats, with the uncertain ones first" width="100%"></td>
    <td align="center" valign="top"><img src="docs/images/en-4-fund.png" alt="The fund page, where a paid cat's photo turns to colour" width="100%"></td>
  </tr>
  <tr>
    <td align="center" valign="top">Each feeder adds one photo per cat they know.</td>
    <td align="center" valign="top">A model in the browser asks up to 7 questions about likely repeats.</td>
    <td align="center" valign="top">People join, split and correct the groups. Their list always beats the model's.</td>
    <td align="center" valign="top">A cat's photo turns to colour when its bill is covered.</td>
  </tr>
</table>

The clinic, using its own link, adds an after-surgery photo before a bill is paid, and everyone who gave sees before and after. A bank fee and an optional tip for the website are shown separately.

```mermaid
flowchart LR
  A["Feeders' photos"] --> B["Find the cat<br/>YOLOX-nano"]
  B --> C["Describe the cat<br/>DINOv2-S and our layer"]
  C --> D{"Same cat?<br/>people answer"}
  D --> E["One list,<br/>corrected by people"]
  E --> F["Neighbours give<br/>simulated"]
  F --> G["Clinic adds<br/>an after photo"]
  G --> H["Bill is paid<br/>simulated"]
```

## Run it

The [live demo](https://street-cat-fund.pages.dev/) is the one-device version on Cloudflare Pages. To run it yourself:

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
