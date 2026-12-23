How the lesson files work
=========================
== Unit name                          (the lessons after this line belong to this unit)
# id | Title | syllabus reference     begins a lesson
## Heading   > important box   - bullet   1. numbered   | table | row |   *word* bold   `code`
:::run in=36,79,0 cols=mark,max       pseudocode the learner can step through; ends with :::
:::flow                               a flowchart drawn from pseudocode; ends with :::
:::py in=7                            Python the learner can run; ends with :::
Every lesson goes in this order: goals, def, explanation with pictures, ex, miss, sum, watch, questions.
:::goals   one goal in each line, ends with :::     (also :::miss mistakes to avoid, :::sum short summary)
:::def     Word | meaning     one in each line, ends with :::
:::ex title                           a worked example; may contain anything else, also :::run; ends with :::
:::fig name | caption                 a drawing from js/figures.js (one line only)
:::photo name | caption               a photo from photos/, with its maker and licence in js/photos.js (one line only)
:::watch                              one link in each line, ends with :::
   yt | video id | title | channel         web | https address | title | website
:::gate (A.B)+C                       a logic circuit with its truth table (one line only)
? question   - wrong option   + right option   ~ why
?= question with a short answer       next line: = answer|another accepted answer
?t in=4,7 cols=n,total Text           trace table question, then :::code ... :::   (the answer is worked out by running it)
?o in=4 Text                          "what is printed" question, then :::code ... :::
