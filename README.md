# Open data descriptions

Most descriptions on data.gov.ie only repeat the title, so this pilot wrote new ones for 2,046 datasets to help people and AI tools find the right data.

[See the page](https://veryrobert.github.io/open-data-descriptions/)

This is an unofficial pilot that is not run by data.gov.ie or the Central Statistics Office (CSO).

## Results

Four AI testers each answered 43 questions.

| Each tester | Current descriptions | New descriptions |
| --- | --- | --- |
| Found data that answers the question | 16 and 20 | 30 and 31 |
| Was sure of the answer | 0 and 1 | 27 and 30 |

AI wrote the questions and marked the answers, and no members of the public took part.

## Write a description

You need Python 3.

```
python3 scripts/describe.py HEBA51
```

The script uses details the CSO publishes and does not use AI.

## What is here

| Folder | Contents |
| --- | --- |
| `data` | Current and new descriptions, with plain English drafts by AI that nobody has checked |
| `docs` | The page |
| `scripts` | The script that writes descriptions |
| `styles` | Styles for the page |
| `test` | Questions, answers, marks and the search tool |

## Change the page

Edit the files in `docs`. To change the styles, edit `styles/styles.scss`, then run `npm install` and `npm run styles`.

## Change the page password

The page asks for a password, which only stops casual viewing because everything in this repo is public.

Run `node scripts/password.mjs "the new password"`, then use the line it prints to replace the `LOCK` line in `docs/js/app.js`.

## Licences

CSO data is used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and has been adapted. The page uses [GOV.UK Frontend](https://github.com/alphagov/govuk-frontend) (MIT) and the Lato typeface (SIL Open Font License).
