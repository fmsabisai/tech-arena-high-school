How the lesson files work
=========================
== Unit name                          (the lessons after this line belong to this unit)
# id | Title | syllabus reference     begins a lesson
## Heading   > important box   - bullet   1. numbered   | table | row |   *word* bold   `code`
:::run in=36,79,0 cols=mark,max       pseudocode the learner can step through; ends with :::
:::flow                               a flowchart drawn from pseudocode; ends with :::
:::py in=7                            Python the learner can run; ends with :::
:::gate (A.B)+C                       a logic circuit with its truth table (one line only)
? question   - wrong option   + right option   ~ why
?= question with a short answer       next line: = answer|another accepted answer
?t in=4,7 cols=n,total Text           trace table question, then :::code ... :::   (the answer is worked out by running it)
?o in=4 Text                          "what is printed" question, then :::code ... :::
