# RuleAI English lexical data

These independent shards are loaded on demand from the RuleAI website. No account, API key or manual import is required. A network connection to the static site is needed on first retrieval of a shard; the engine itself uses no language model.

## Definitions and synonyms

Source: [Wordset](https://github.com/wordset/wordset-dictionary), revision 4503bfafbe4556361a296b9d368c18168dfb56c3, including Princeton WordNet 3.0. The data is under CC BY-SA 4.0 and the WordNet licence in LICENSE-wordset.txt. RuleAI retains the word, part of speech, definition and available synonyms, omitting examples and source IDs. The derived definition and synonym dataset is distributed under the same licences. The pronunciation fields are independently sourced and licensed as below.

## Pronunciation

Source: [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), revision 74790861f652b15e4ac49015a90074ad62a27690, file blob 2c0411740cce3e2026a80b90b650d5f6a7258164. Copyright Carnegie Mellon University, BSD-style licence reproduced in LICENSE-cmudict.txt. The source phonemic transcriptions are American English and may have multiple variants. RuleAI groups variants by word and renders an approximate IPA phoneme string, plus primary-stress vowel position and original CMU phones. The optional Listen button uses the available device voice, not an audio recording from CMU.

## Etymology

Source: Gerard de Melo's Etymological Wordnet 2013-02-08, based primarily on English Wiktionary contributors, distributed via [ety-python](https://github.com/jmsv/ety-python/tree/15ddf84b658bb1ccc91e793e2014d17fde80457b/ety/data). CC BY-SA 3.0, original notice in NOTICE-etymology.txt. RuleAI extracts English immediate lexical origin links and follows unambiguous continuations to a maximum of eight edges. It retains alternative immediate paths without pretending each is a full sense-specific derivation. Generated etymology shards and their manifest are distributed under CC BY-SA 3.0. The small explanatory seed in index.html is separately referenced to its Wiktionary pages.

Citations: Gerard de Melo and Gerhard Weikum, Towards Universal Multilingual Knowledge Bases, GWC 2010.

The datasets are broad but incomplete, contain errors, and are not restricted to current common vocabulary. Missing entries and ambiguous origins must be reported as such. RuleAI never guesses a Latin or Greek origin based solely on spelling.

## Published corpus counts

- 107,947 defined headwords and 162,848 senses.
- 126,052 headwords with pronunciation data (135,164 variants).
- 202,442 distinct dictionary or pronunciation headwords.
- 99,937 English headwords with recorded etymological links; 62,601 root forms with recorded English derivatives.
