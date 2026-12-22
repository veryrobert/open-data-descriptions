# Open data descriptions

Most descriptions on data.gov.ie only repeat the title. This pilot rewrote 2,046 of them, so people and AI tools can find the right data.

[See the page](https://veryrobert.github.io/open-data-descriptions/)

This is unofficial. It is not run by data.gov.ie or the Central Statistics Office (CSO).

## Results

Four AI testers each answered 43 questions.

| Each tester | Current descriptions | New descriptions |
| --- | --- | --- |
| Found data that answers the question | 16 and 20 | 30 and 31 |
| Was sure of the answer | 0 and 1 | 27 and 30 |

AI wrote the questions and marked the answers. No members of the public took part.

## Write a description

You need Python 3.

```
python3 scripts/describe.py HEBA51
```

The script uses details the CSO publishes. It does not use AI.

## What is here

| Folder | Contents |
| --- | --- |
| `data` | Current and new descriptions. The plain English drafts are by AI and nobody has checked them |
| `docs` | The page |
| `scripts` | The script that writes descriptions |
| `styles` | Styles for the page |
| `test` | Questions, answers, marks and the search tool |

## Change the page

Edit the files in `docs`. To change the styles, edit `styles/styles.scss`, then run `npm install` and `npm run styles`.

## Licences

CSO data is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and has been adapted. The page uses [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) (MIT) and the Lato typeface (SIL Open Font License).
