/* CODE LAB: the course.
   Every level = the best YouTube lesson for the topic (embedded, never
   downloaded), cut into short segments, each followed by drills on exactly
   what that segment taught, then a project that goes into the portfolio.

   Step kinds:
     watch   { vid, start, end, title, note }
     watch   may carry stops: [{ at, q, choices, answer, why }]. The video pauses
             at `at` seconds and asks one quick question about what was just said.
     predict { c, code, choices, answer, why }
     blank   { c, code with ____ , choices, answer, why, given, inputs }  tap the missing piece
     order   { c, title, prompt, lines, trials }  tap the lines into a working order
     write   { c, title, prompt, starter, trials | check, hints, solution }
     fix     same as write, starter is broken on purpose
     project same as write, saved to the portfolio when it passes
   trials: [{ given:{}, inputs:[], out:"exact printed output" }]
   check : python run after the learner's code; `out` holds what was printed.
           Raise AssertionError("message") to fail with that message. */

const VIDEOS = {
  /* official, first-party lessons */
  af_1:   { id: 'JpGtOfSgR-c', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 1: Introduction to AI Fluency' },
  af_2b:  { id: 'W4Ua6XFfX9w', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 2B: The 4D Framework' },
  af_3a:  { id: 'RyvXxApfHkk', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 3A: What is generative AI?' },
  af_3b:  { id: 'W5cga7xipRI', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 3B: Capabilities and limitations' },
  af_4:   { id: 'EljzyfdYkrc', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 4: A closer look at Delegation' },
  af_6:   { id: 'DmgujoZ1mmk', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 6: A closer look at Description' },
  af_7:   { id: '2YCaBqP8muw', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 7: Effective prompting techniques' },
  af_8:   { id: 'Y0KidGr9Z2Y', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 8: A closer look at Discernment' },
  af_10:  { id: 'QbLf2zb3oPc', by: 'Anthropic', official: true, year: 2025, name: 'AI Fluency, Lesson 10: A closer look at Diligence' },
  prompting101: { id: 'ysPbXH0LpIE', by: 'Anthropic', official: true, year: 2025, name: 'Prompting 101' },
  google_llm: { id: 'zizonToFXDs', by: 'Google Cloud', official: true, year: 2023, name: 'Introduction to large language models' },
  cc_30:  { id: '6eBSHbLKuN0', by: 'Anthropic', official: true, year: 2025, name: 'Mastering Claude Code in 30 minutes' },
  vibe:   { id: 'fHWFF_pnqDk', by: 'Anthropic', official: true, year: 2025, name: 'Vibe coding in prod' },
  mcp:    { id: 'CQywdSdi5iA', by: 'Anthropic', official: true, year: 2025, name: 'The Model Context Protocol (MCP)' },
  agents: { id: 'uhJJgc-0iTQ', by: 'Anthropic', official: true, year: 2025, name: 'Building more effective AI agents' },
  gh_git: { id: 'r8jQ9hVA2qs', by: 'GitHub', official: true, year: 2024, name: 'A brief introduction to Git for beginners' },
  gh_guide: { id: 'NUELGzIHT-I', by: 'GitHub', official: true, year: 2025, name: "The ultimate beginner's guide to GitHub" },
  cs50p_0: { id: 'JP7ITIXGpHk', by: 'Harvard CS50', official: true, year: 2022, name: 'CS50P Lecture 0: Functions, Variables' },
  /* well known teachers, not first-party */
  mosh_py:  { id: 'kqtD5dpn9C8', by: 'Programming with Mosh', name: 'Python for Beginners' },
  corey_fn: { id: '9Os0o3wzS_I', by: 'Corey Schafer', name: 'Python Tutorial for Beginners 8: Functions' },
  corey_dict: { id: 'daefaLgNkw0', by: 'Corey Schafer', name: 'Python Tutorial for Beginners 5: Dictionaries' },
  corey_try: { id: 'NIWwJbo-9_8', by: 'Corey Schafer', name: 'Using Try/Except Blocks for Error Handling' },
  corey_req: { id: 'tb8gHvYlCFs', by: 'Corey Schafer', name: 'Python Requests Tutorial' },
  karpathy: { id: 'zjkBMFhNj_g', by: 'Andrej Karpathy', name: 'Intro to Large Language Models' },
  jeffsu:   { id: 'FwOTs4UxQS4', by: 'Jeff Su', name: 'AI Agents, Clearly Explained' },
  tim_agent: { id: 'bTMPwUgLZf0', by: 'Tech With Tim', name: 'Build an AI Agent From Scratch in Python' },
  tim_cc:   { id: 'ntDIxaeo3Wg', by: 'Tech With Tim', name: 'Claude Code: Full Tutorial for Beginners' },
  mosh_js:  { id: 'W6NZfCO5SIk', by: 'Programming with Mosh', name: 'JavaScript Course for Beginners' },
  mosh_html: { id: 'qz0aGYrrlhU', by: 'Programming with Mosh', name: 'HTML Tutorial for Beginners' },
  fcc_git:  { id: 'RGOj5yH7evk', by: 'freeCodeCamp.org', name: 'Git and GitHub for Beginners' },
};

/* Plain names for the skills the app tracks. */
const CONCEPTS = {
  print: 'print()', strings: 'text in quotes', repeat: 'repeating text',
  fourd: 'the 4 Ds', delegation: 'delegation', describe: 'describing what you want', pcontext: 'giving context',
  pexamples: 'showing examples', pthink: 'think first', prole: 'role and tone', iterate: 'improving a prompt',
  discern: 'judging AI output', feedback: 'giving feedback', diligence: 'using AI responsibly', transparent: 'being open about AI',
  vibe: 'what vibe coding is', verify: 'checking work you did not write', scope: 'where vibe coding is safe', pm: 'being the product manager',
  agent: 'what an agent is', simple: 'keeping agents simple', seeit: 'seeing what the agent sees', mcp: 'MCP', tool: 'tools are functions',
  llm: 'what a language model is', llmdev: 'building with a model', cc: 'AI coding tools', plan: 'plan before code',
  ctxfile: 'project notes for the AI', review: 'reviewing AI code', git: 'Git basics',
  genai: 'what generative AI is', training: 'how a model is trained', context: 'the context window',
  limits: 'what AI cannot do', halluc: 'hallucinations', variable: 'why answers vary', human: 'your part of the job',
  variables: 'variables', names: 'exact names', input: 'input()',
  convert: 'int, float, str', methods: 'text methods', math: 'math',
  compare: 'comparisons', logic: 'and, or, not', ifs: 'if, elif, else',
  whiles: 'while loops', lists: 'lists', listops: 'list methods',
  fors: 'for loops', range: 'range()', total: 'adding up in a loop',
  def: 'writing functions', returns: 'return', params: 'function inputs',
};

/* Solved examples the coach shows after two misses on the same skill. */
const WORKED = {
  print: { code: `print("Good morning")`, notes: ['print is the command.', 'The text goes inside the brackets, in quotes.', 'Python shows exactly what is between the quotes.'] },
  repeat: { code: `print("-" * 5)`, notes: ['Text times a number repeats the text.', 'This prints -----'] },
  variables: { code: `city = "Newark"\nyear = 2026\nprint(city)\nprint(year)`, notes: ['Name on the left, one = sign, value on the right.', 'Text gets quotes. Numbers and True/False do not.', 'Use the name later with no quotes.'] },
  names: { code: `first = "Sam"\nprint(first)`, notes: ['Python reads first and First as two different names.', 'Copy the name letter for letter.'] },
  input: { code: `color = input("Favorite color? ")\nprint("Nice, " + color)`, notes: ['input() waits for the person to type.', 'What they type is saved in the variable.', '+ glues two pieces of text together.'] },
  convert: { code: `year = input("Year? ")\nage = 2026 - int(year)\nprint("Age: " + str(age))`, notes: ['input() always gives text, even when it looks like a number.', 'int() turns text into a whole number. float() allows decimals.', 'str() turns a number back into text so + can join it.'] },
  methods: { code: `word = "Hello"\nprint(word.upper())\nprint("ell" in word)`, notes: ['A dot after text runs a tool on it.', 'upper() and lower() give you a new copy.', 'in answers True or False.'] },
  math: { code: `price = 12\nqty = 3\ntotal = price * qty\ntotal -= 5\nprint(total)`, notes: ['* multiplies, / divides.', 'total -= 5 means: take 5 off total.', 'Multiply and divide happen before add and subtract.'] },
  ifs: { code: `speed = 70\nif speed > 65:\n    print("Slow down")\nelif speed > 40:\n    print("Good")\nelse:\n    print("Speed up")\nprint("Done")`, notes: ['Each test ends with a colon.', 'The lines under it move in 4 spaces.', 'Python runs the first test that is true and skips the rest.', 'A line back at the edge always runs.'] },
  whiles: { code: `n = 3\nwhile n >= 1:\n    print(n)\n    n = n - 1\nprint("Go")`, notes: ['The loop repeats while the test is true.', 'Something inside must change n, or it never stops.', 'Back at the edge = after the loop.'] },
  lists: { code: `team = ["Ana", "Bo", "Cy"]\nprint(team[0])\nprint(team[-1])`, notes: ['Square brackets, commas between items.', 'Positions start at 0.', '-1 is the last item.'] },
  listops: { code: `bag = ["keys"]\nbag.append("phone")\nprint(bag)\nprint(len(bag))`, notes: ['append adds to the end.', 'len counts the items.'] },
  fors: { code: `for name in ["Ana", "Bo"]:\n    print("Hi " + name)`, notes: ['The loop hands you one item at a time.', 'name is each item in turn.', 'Indented lines run once per item.'] },
  total: { code: `nums = [4, 6, 10]\ntotal = 0\nfor n in nums:\n    total = total + n\nprint(total)`, notes: ['Start the total at 0 before the loop.', 'Add each item inside the loop.', 'Print after the loop, back at the edge.'] },
  def: { code: `def shout(word):\n    return word.upper() + "!"\n\nprint(shout("hey"))`, notes: ['def, a name, inputs in brackets, a colon.', 'The body is indented.', 'return hands the answer back to whoever called it.'] },
  returns: { code: `def add(a, b):\n    return a + b\n\nresult = add(2, 3)\nprint(result)`, notes: ['print only shows a value on screen.', 'return gives the value back so you can save and reuse it.', 'A function with no return gives back None.'] },
};

const LEVELS = [
  /* ------------------------------------------------------------ 1 */
  { n: 1, title: 'What AI is', goal: 'What generative AI is, how it learns, and where it goes wrong.', video: 'af_3a',
    gets: 'A clear picture of what AI can and cannot do', steps: [
    { t: 'watch', vid: 'af_3a', start: 0, end: 371, title: 'What is generative AI?', nocode: true, stops: [
      { at: 62, q: 'What makes generative AI different from older AI?', choices: ['It creates new content', 'It only sorts things into groups', 'It needs no data'], answer: 0, why: 'Older AI might label an email as spam. Generative AI can write a brand new email.' },
      { at: 172, q: "Which three things made today's AI possible?", choices: ['Faster phones, bigger screens, more apps', 'Better model designs, huge amounts of data, more computing power', 'More programmers, more websites, more ads'], answer: 1, why: 'A new design called the transformer, an explosion of digital data, and far more computing power.' },
      { at: 292, q: 'When you ask it something, where does the answer come from?', choices: ['It looks up a ready-made answer in a database', 'It writes new text from patterns it learned', 'A person types it'], answer: 1, why: 'It is not retrieving saved answers. It generates new text that follows from what you wrote.' } ] },
    { t: 'pick', c: 'genai', q: 'A tool reads 1,000 emails and marks each one spam or not spam. Is that generative AI?', choices: ['Yes', 'No'], answer: 1,
      why: 'Sorting existing things is traditional AI. Generative AI makes something new, like writing the email.' },
    { t: 'pick', c: 'training', q: 'During pre-training, what is the model practicing over and over?', choices: ['Predicting what text comes next', 'Memorizing websites word for word', 'Searching the internet'], answer: 0,
      why: 'It sees text and predicts what comes next, billions of times. That builds its map of language and knowledge.' },
    { t: 'pick', c: 'training', q: 'After pre-training comes fine-tuning. What does the model learn there?', choices: ['To follow instructions and be helpful and safe', 'New facts about this week', 'How to run faster'], answer: 0,
      why: 'Fine-tuning shapes behavior: following instructions, giving helpful answers, avoiding harmful content.' },
    { t: 'pick', c: 'context', q: 'What is the context window?', choices: ['The date its training stopped', 'How much the AI can take into account at one time', 'The size of the chat box on your screen'], answer: 1,
      why: 'It covers your prompts, its replies and anything you shared. Past that limit, it cannot see the information.' },
    { t: 'watch', vid: 'af_3b', start: 0, end: 428, title: 'What it can and cannot do', nocode: true, stops: [
      { at: 118, q: 'In one conversation, can it use something you said earlier?', choices: ['Yes, while it is still inside the context window', 'No, every message starts from zero'], answer: 0, why: 'It keeps the thread of the conversation and builds on what you said.' },
      { at: 207, q: 'What is a hallucination?', choices: ['The AI refuses to answer', 'The AI says something false and sounds sure about it', 'The AI answers slowly'], answer: 1, why: 'It generates from patterns, so it can produce something that sounds right and is wrong.' },
      { at: 287, q: 'You ask the same question twice and get two different answers. Is it broken?', choices: ['Yes', 'No, some variation is normal'], answer: 1, why: 'These models are not fully predictable by default. Great for brainstorming, risky when you need the exact same result.' } ] },
    { t: 'pick', c: 'limits', q: 'A model has a knowledge cutoff of November 2024. You ask who won a game played last week. What is true?', choices: ['It knows, because it is always up to date', 'It cannot know from training alone. It needs a tool like web search', 'It will always tell you it does not know'], answer: 1,
      why: 'Training stops at the cutoff. Without a search tool it has no knowledge of later events, and it may guess.' },
    { t: 'pick', c: 'halluc', q: 'The AI gives you a statistic and it sounds right. You want it in a report for your boss. What do you do first?', choices: ['Use it, because it sounded confident', 'Ask it if it is sure, and accept the answer', 'Check it against a real source yourself'], answer: 2,
      why: 'Sounding sure is not the same as being right. You verify anything that matters.' },
    { t: 'pick', c: 'variable', q: "When is the AI's variety most useful?", choices: ['Brainstorming ideas', 'Calculating payroll', 'Copying a contract exactly'], answer: 0,
      why: 'Variety helps when you want many different ideas. It needs care when you need accuracy or the same result every time.' },
    { t: 'pick', c: 'limits', q: "A very capable AI cannot answer a question about your company's sales. What is the most likely reason?", choices: ['It is not smart enough', 'It has no access to that data', 'Sales are too complicated'], answer: 1,
      why: 'Like a brilliant coworker locked out of the company database. Without access to the data, it cannot help.' },
    { t: 'pick', c: 'human', q: 'In good work with AI, what stays your job?', choices: ['Nothing, the AI handles it', 'Judgment, checking the result, and taking responsibility', 'Typing faster'], answer: 1,
      why: 'People bring critical thinking, judgment and ethical oversight. The AI brings speed and breadth.' },
  ] },

  /* --------------------------------------- AI levels being written */
  { n: 2, title: 'Working with AI', goal: 'A simple framework for when to use AI and how to stay in charge.', video: 'af_1', video2: 'af_2b',
    gets: 'The 4D framework: delegation, description, discernment, diligence', steps: [
    { t: 'watch', vid: 'af_1', start: 0, end: 250, title: 'Why AI fluency', nocode: true, stops: [
      { at: 102, q: 'What is this course mostly about?', choices: ['The technology inside AI', 'How people work with AI', 'Memorizing prompt tricks'], answer: 1, why: 'It is about you: how you interact and collaborate with AI, more than the technology itself.' },
      { at: 197, q: 'Which skill asks: how do we evaluate what AI gives us?', choices: ['Delegation', 'Description', 'Discernment'], answer: 2, why: 'Discernment is judging what comes back. Delegation is deciding what to hand over. Description is saying what you want.' } ] },
    { t: 'pick', c: 'fourd', q: 'Why does the course teach core skills instead of a list of prompt tricks?', choices: ['Tricks are harder to type', 'Tricks go out of date fast. Core skills keep working as AI changes', 'Skills are only for experts'], answer: 1,
      why: 'The AI world moves quickly. A solid framework still works when the tools change.' },
    { t: 'watch', vid: 'af_2b', start: 0, end: 308, title: 'The 4D framework', nocode: true, stops: [
      { at: 101, q: 'Delegation is mainly about what?', choices: ['Handing everything to the AI', 'Deciding which work you do, which the AI does, and which you do together', 'Typing prompts quickly'], answer: 1, why: 'It is not offloading. It is having a clear goal and choosing how to split the work.' },
      { at: 162, q: 'Which one is better description?', choices: ['Make me a logo.', 'A logo request that explains the company, the audience and the style you want'], answer: 1, why: 'Clear description covers what you want, the format, the context and the tone.' },
      { at: 219, q: 'What does discernment mean?', choices: ['Evaluating what the AI gave you', 'Trusting the first answer', 'Writing longer prompts'], answer: 0, why: 'Is it accurate? Does the reasoning hold? Does it actually help you move forward?' },
      { at: 264, q: 'Who is accountable for work you did with AI?', choices: ['The AI', 'The company that made the AI', 'You'], answer: 2, why: 'Diligence means taking ownership of the work you do with AI.' } ] },
    { t: 'pick', c: 'fourd', q: 'You decide the AI will summarize the reports, and you will make the final call. Which D is that?', choices: ['Delegation', 'Description', 'Discernment', 'Diligence'], keep: true, answer: 0,
      why: 'Delegation: choosing who handles which part of the work.' },
    { t: 'pick', c: 'fourd', q: 'You tell the AI the audience, the format and the tone you want. Which D is that?', choices: ['Delegation', 'Description', 'Discernment', 'Diligence'], keep: true, answer: 1,
      why: 'Description: communicating clearly what you need.' },
    { t: 'pick', c: 'fourd', q: "You read the AI's marketing plan and notice it does not fit your brand. Which D is that?", choices: ['Delegation', 'Description', 'Discernment', 'Diligence'], keep: true, answer: 2,
      why: 'Discernment: evaluating what the AI gave you with your own judgment.' },
    { t: 'pick', c: 'fourd', q: 'Before pasting customer data into a chatbot, you check whether that is allowed. Which D is that?', choices: ['Delegation', 'Description', 'Discernment', 'Diligence'], keep: true, answer: 3,
      why: 'Diligence: using AI responsibly, including protecting sensitive data.' },
    { t: 'watch', vid: 'af_4', start: 0, end: 336, title: 'A closer look at delegation', nocode: true, stops: [
      { at: 160, q: 'What comes first in good delegation?', choices: ['Picking the newest AI tool', 'Being clear about what you are trying to accomplish', 'Writing a very long prompt'], answer: 1, why: 'This is problem awareness. Without a clear goal, even the most advanced AI will not get you there.' },
      { at: 230, q: 'What is platform awareness?', choices: ['Knowing what different AI systems can and cannot do', 'Knowing your password', 'Knowing the price of each plan'], answer: 0, why: 'Different AI systems have different strengths and limits. The best way to learn them is hands-on.' },
      { at: 301, q: 'What is task delegation?', choices: ['Letting the AI decide everything', 'Dividing the work between you and the AI so each does what it is best at', 'Doing all of it yourself'], answer: 1, why: 'Some parts get automated, some you do together, and some stay with you.' } ] },
    { t: 'pick', c: 'delegation', q: 'You have not decided what a good result looks like. You hand the job to an AI anyway. What is likely?', choices: ['The AI figures out your goal for you', 'You get something, and you cannot tell if it is right', 'It refuses to answer'], answer: 1,
      why: 'Problem awareness comes first. If you do not know the goal, you cannot judge the result.' },
    { t: 'pick', c: 'delegation', q: 'Which of these is best kept for yourself?', choices: ['Summarizing a 40 page document', 'The final decision on who gets hired', 'Fixing typos'], answer: 1,
      why: 'Simple but time-consuming work is a good fit for AI. Critical judgment and final decisions stay with you.' },
    { t: 'pick', c: 'delegation', q: 'According to the lesson, the most effective AI collaborators are what?', choices: ['People who know their own field first, and AI second', 'People with the most expensive plan', 'People who never check the output'], answer: 0,
      why: 'You need to know your own work well enough to direct the AI and to know when a human must step in.' },
    { t: 'pick', c: 'delegation', q: 'Good delegation is NOT what?', choices: ['Thinking about what the AI is good at', 'Handing over the wheel and calling it a day', 'Splitting the work on purpose'], answer: 1,
      why: 'It is making thoughtful choices that use the strengths of both you and the AI.' },
  ] },
  { n: 3, title: 'Prompting', goal: 'Say what you want so the AI can actually do it.', video: 'af_6', video2: 'af_7',
    gets: 'Six prompting techniques you can use on any AI', steps: [
    { t: 'watch', vid: 'af_6', start: 0, end: 249, title: 'A closer look at description', nocode: true, stops: [
      { at: 106, q: 'What should you never make the AI do?', choices: ['Read your whole prompt', 'Guess what you want', 'Answer in a format'], answer: 1, why: 'Say the context, the task, the format, the audience and the style. Do not make it guess.' },
      { at: 196, q: 'The lesson says AI tools are not databases or vending machines. What are they?', choices: ['Search engines', 'Interactive systems that behave differently depending on how you work with them', 'Calculators'], answer: 1, why: 'How you set up the interaction changes what you get back.' } ] },
    { t: 'pick', c: 'describe', q: '"Write it as a one page summary for busy managers." What kind of description is this?', choices: ['Product: what you want made', 'Process: how it should work', 'Performance: how it should behave'], keep: true, answer: 0,
      why: 'It defines the thing you want: the format, the length and the audience.' },
    { t: 'pick', c: 'describe', q: '"First list the facts, then compare them, then give your recommendation." What kind of description is this?', choices: ['Product: what you want made', 'Process: how it should work', 'Performance: how it should behave'], keep: true, answer: 1,
      why: 'It guides the steps the AI takes to get to the result.' },
    { t: 'pick', c: 'describe', q: '"Do not give me the answer. Ask me questions so I work it out myself." What kind of description is this?', choices: ['Product: what you want made', 'Process: how it should work', 'Performance: how it should behave'], keep: true, answer: 2,
      why: 'It sets how the AI acts with you during the conversation.' },
    { t: 'watch', vid: 'af_7', start: 0, end: 345, title: 'Prompting: context, examples, constraints', nocode: true, stops: [
      { at: 207, q: 'Which prompt gives the AI more to work with?', choices: ['Tell me about climate change.', 'Explain three impacts of climate change on farming in tropical regions. I am preparing for a job interview.'], answer: 1, why: 'Context: what you want, why you want it, and who you are.' },
      { at: 292, q: 'When do examples help the most?', choices: ['When you want a specific style or format', 'Never', 'Only for math'], answer: 0, why: 'Try without examples first. Add them when you need it to follow a particular style.' },
      { at: 337, q: 'Which one is an output constraint?', choices: ['Keep it under 200 words, as a bulleted list', 'Please and thank you', 'Hello'], answer: 0, why: 'Constraints spell out the length, the format and the details of what comes back.' } ] },
    { t: 'pick', c: 'pcontext', q: 'Which prompt is better?', choices: ['Write a cover letter.', 'Write a cover letter for a barista job at a local cafe. I am 18, it is my first job, and I helped run a school fundraiser. Friendly tone, under 150 words.'], answer: 1,
      why: 'The second one gives context, the audience, the tone and a length limit. Nothing is left to guess.' },
    { t: 'pick', c: 'pexamples', q: 'You want product names in your exact style, and the AI keeps missing it. What is the best next move?', choices: ['Ask the same thing ten more times', 'Show it two or three names you like', 'Make the prompt shorter'], answer: 1,
      why: 'Showing examples of what good looks like lets the AI copy the pattern.' },
    { t: 'pick', c: 'pcontext', q: 'Which detail is NOT useful context?', choices: ['Who the result is for', 'Why you need it', 'That you are in a hurry, written in capital letters'], answer: 2,
      why: 'Useful context is what you want, why, and who you are. Shouting adds nothing.' },
    { t: 'watch', vid: 'af_7', start: 345, end: 702, title: 'Prompting: steps, thinking, role, trying again', nocode: true, stops: [
      { at: 407, q: 'For a complex task, what helps?', choices: ['One very long sentence', 'Breaking it into steps', 'Typing it twice'], answer: 1, why: 'Laying out the steps lets the AI follow your thinking. It matters most when the job depends on your own experience.' },
      { at: 472, q: 'Why ask the AI to think before it answers?', choices: ['It makes the answer shorter', 'The answer is more thorough, and you can see where it goes wrong', 'It costs less'], answer: 1, why: 'Thinking first is different from explaining afterwards. You also get to see its reasoning.' },
      { at: 527, q: '"Explain this as an experienced science teacher talking to a bright 10 year old." What does that set?', choices: ['A role and a tone', 'A word limit', 'An example'], answer: 0, why: 'A role tells the AI the expertise, the point of view and the style you want.' },
      { at: 627, q: 'Your first result is not what you wanted. Now what?', choices: ['Paste the same prompt again', 'Give up on it', 'Say what is off, add detail, and try again'], answer: 2, why: 'The first try is rarely perfect. Each reply is feedback for your next prompt.' } ] },
    { t: 'pick', c: 'pthink', q: 'Which line asks the AI to think first?', choices: ['Answer as fast as you can.', 'Before answering, think through this problem carefully.', 'Be confident.'], answer: 1,
      why: 'Giving it room to reason before it answers leads to more careful work.' },
    { t: 'pick', c: 'prole', q: 'You want feedback on your resume the way a hiring manager would see it. What do you add?', choices: ['A role: act as a hiring manager for this kind of job', 'More exclamation marks', 'Nothing, it knows'], answer: 0,
      why: 'A role sets the point of view and the level of expertise.' },
    { t: 'pick', c: 'iterate', q: 'You are not sure how to ask for what you need. What does the lesson suggest?', choices: ['Use the shortest prompt possible', 'Ask the AI to help you write the prompt', 'Wait for a better AI'], answer: 1,
      why: 'You can tell it your goal and ask it to help you craft an effective prompt.' },
    { t: 'pick', c: 'iterate', q: 'Which is a common prompting mistake?', choices: ['Giving background information', 'Assuming the AI can read your mind', 'Stating the format you want'], answer: 1,
      why: 'The other common one is cramming too many tasks into a single prompt.' },
    { t: 'pick', c: 'iterate', q: 'You asked a factual question and the answer matters. What can you do?', choices: ['Ask how confident it is, then check it yourself', 'Trust it if it is long', 'Ask it twice and pick the longer answer'], answer: 0,
      why: 'You can ask about its confidence, and you still verify anything important.' },
  ] },
  { n: 4, title: 'Checking AI work', goal: 'Catch mistakes, made-up facts and weak answers before they cost you.', video: 'af_8', video2: 'af_10',
    gets: 'A habit of checking the answer, the reasoning and your own responsibility', steps: [
    { t: 'watch', vid: 'af_8', start: 0, end: 310, title: 'A closer look at discernment', nocode: true, stops: [
      { at: 64, q: 'What is discernment, in plain words?', choices: ['Your quality control for working with AI', 'A way to write prompts', 'A paid feature'], answer: 0, why: 'It is deciding whether what you got back actually meets your needs.' },
      { at: 152, q: 'Process discernment looks at what?', choices: ['Only the spelling', 'How the AI got to its answer', 'How fast it replied'], answer: 1, why: 'Watch for logical errors, lost attention, wrong steps and going in circles.' },
      { at: 264, q: 'You spot a problem in the output. What usually fixes it?', choices: ['Opening a new account', 'Better description: say what is wrong and what you want instead', 'Nothing can fix it'], answer: 1, why: 'Good feedback names the problem, explains why, and gives a concrete suggestion.' } ] },
    { t: 'pick', c: 'discern', q: "The AI's summary has the wrong sales number in it. What did you just judge?", choices: ['The product: what it made', 'The process: how it got there', 'The performance: how it behaves with you'], keep: true, answer: 0,
      why: 'Product discernment: is the output accurate, fitting and useful?' },
    { t: 'pick', c: 'discern', q: 'The AI keeps circling the same point and ignores the new information you gave it. What did you just judge?', choices: ['The product: what it made', 'The process: how it got there', 'The performance: how it behaves with you'], keep: true, answer: 1,
      why: 'Process discernment: how it is working through the task.' },
    { t: 'pick', c: 'discern', q: 'It asks you five questions when you wanted one short answer. What did you just judge?', choices: ['The product: what it made', 'The process: how it got there', 'The performance: how it behaves with you'], keep: true, answer: 2,
      why: 'Performance discernment: how it communicates and behaves with you.' },
    { t: 'pick', c: 'feedback', q: 'Which feedback will improve the next answer the most?', choices: ['This is bad. Fix it.', 'Try again.', 'The tone is too formal. Make it sound like a friendly text and cut it to three sentences.'], answer: 2,
      why: 'Say what is off and what you want instead. Vague feedback gets vague fixes.' },
    { t: 'pick', c: 'discern', q: 'What two things do you need in order to judge AI output well?', choices: ['A fast computer and a paid plan', 'Knowing the subject, and knowing how AI tends to go wrong', 'A long prompt and a short prompt'], answer: 1,
      why: "You need enough knowledge to judge quality, plus an understanding of AI's typical shortcomings." },
    { t: 'watch', vid: 'af_10', start: 0, end: 399, title: 'A closer look at diligence', nocode: true, stops: [
      { at: 62, q: 'Diligence is about what?', choices: ['Typing faster', 'Taking responsibility for how you use AI', 'Getting longer answers'], answer: 1, why: 'It keeps your AI use rigorous, transparent and accountable.' },
      { at: 180, q: 'Before sharing sensitive company information with an AI, what should you do?', choices: ['Just paste it in', 'Check the data policy and whether your organization allows it', 'Ask the AI if it is okay'], answer: 1, why: 'This is creation diligence: being thoughtful about which AI you use and how.' },
      { at: 252, q: 'What is transparency diligence?', choices: ['Hiding that you used AI', "Being open about AI's role with the people who need to know", 'Sharing your password'], answer: 1, why: 'People have a right to know when AI played a significant role in work or decisions that affect them.' },
      { at: 308, q: 'You share something AI wrote. Who is responsible for its accuracy?', choices: ['You', 'The AI', 'Nobody'], answer: 0, why: 'This is deployment diligence. You verify the facts and you own the result.' } ] },
    { t: 'pick', c: 'diligence', q: 'A journalist uses AI to help draft an article. What has to happen before it is published?', choices: ['Nothing, AI already checked it', 'Every fact and source gets verified', 'The AI promises it is correct'], answer: 1,
      why: 'The same standard applies as for any other work. The human is accountable.' },
    { t: 'pick', c: 'transparent', q: 'You used AI for most of a report. Your client expects it to be your own work. What does diligence ask of you?', choices: ['Say nothing', 'Be open about the role AI played', 'Delete the chat'], answer: 1,
      why: "Being honest about AI's role keeps trust and keeps everyone on the same page." },
    { t: 'pick', c: 'diligence', q: 'Which one is creation diligence?', choices: ['Checking how an AI service handles your data before you use it', 'Posting the result online', 'Fixing a typo'], answer: 0,
      why: 'Creation diligence is about which AI systems you choose and how you work with them.' },
    { t: 'pick', c: 'diligence', q: "The AI's answer was wrong and you sent it to your boss without checking. Whose mistake is it?", choices: ["The AI's", 'Yours', "The internet's"], answer: 1,
      why: 'When you share AI-assisted work, you are responsible for its accuracy.' },
    { t: 'pick', c: 'transparent', q: 'Does every setting expect the same level of disclosure about AI use?', choices: ['Yes, always the same', 'No. School, work and personal projects can have different rules, so find out which apply', 'Disclosure is never needed'], answer: 1,
      why: 'Different settings have different expectations. Learn the rules that apply to you.' },
  ] },
  { n: 5, title: 'Inside a language model', goal: 'What is happening when a model answers you.', video: 'google_llm',
    gets: 'The right mental model of a language model', steps: [
    { t: 'watch', vid: 'google_llm', start: 0, end: 194, title: 'What a large language model is', nocode: true, stops: [
      { at: 102, q: 'In the dog example, what do basic commands like sit and stay stand for?', choices: ['Pre-training: general skills', 'Fine-tuning for a special job', 'A mistake in training'], answer: 0, why: 'General training first. Special training, like for a police dog, is added on top. Models work the same way.' },
      { at: 162, q: 'What does the word large refer to?', choices: ['Long answers', 'A huge training data set and a huge number of parameters', 'A big screen'], answer: 1, why: 'Large means the amount of data it learned from, and the number of parameters inside it.' },
      { at: 190, q: 'Why do most organizations fine-tune an existing model instead of building their own?', choices: ['Only a few organizations have the resources to train one from scratch', 'It is against the rules', 'Their own would be too accurate'], answer: 0, why: 'A few build the general model. Everyone else adapts it with a much smaller data set.' } ] },
    { t: 'pick', c: 'llm', q: 'A general model gets extra training on a small set of medical records. What is that called?', choices: ['Pre-training', 'Fine-tuning', 'Prompting'], keep: true, answer: 1,
      why: 'Pre-training builds general ability. Fine-tuning tailors it to one field with a small data set.' },
    { t: 'pick', c: 'llm', q: 'Which of these is a common language problem a general model already handles?', choices: ['Summarizing a document', 'Driving a car', 'Printing a page'], answer: 0,
      why: 'Classifying text, answering questions, summarizing and generating text are the common ones.' },
    { t: 'watch', vid: 'google_llm', start: 384, end: 531, title: 'Building with a model, and the old way', nocode: true, stops: [
      { at: 420, q: 'With a language model, what do you mostly need to think about?', choices: ['Buying hardware', 'Prompt design', 'Collecting training examples'], answer: 1, why: 'You do not train anything. You write a prompt that is clear, concise and informative.' },
      { at: 464, q: 'What did the traditional way need that this does not?', choices: ['Training examples, compute time and deep knowledge of the field', 'A keyboard', 'An internet connection'], answer: 0, why: 'The old way meant gathering examples and training a model for each job.' },
      { at: 528, q: 'The three business questions got useful answers. What made that happen?', choices: ['Luck', 'Prompt design', 'A bigger computer'], answer: 1, why: 'Each question was written clearly, with the numbers it needed.' } ] },
    { t: 'pick', c: 'llmdev', q: 'A small shop wants an AI to answer customer questions. What is the big change from the old way?', choices: ['They need to hire a research team', 'They can start by writing good prompts for an existing model, with no training first', 'They need a warehouse of computers'], answer: 1,
      why: 'That is why people who are not experts can build with these models now.' },
    { t: 'watch', vid: 'google_llm', start: 531, end: 721, title: 'Prompts, model types, and thinking out loud', nocode: true, stops: [
      { at: 600, q: 'Prompt design and prompt engineering: what is the difference?', choices: ['They are the same', 'Design is a clear prompt for the task. Engineering is extra work to push performance higher', 'Design is only for images'], answer: 1, why: 'Design is always needed. Engineering matters when you need high accuracy.' },
      { at: 674, q: 'A generic language model works most like what?', choices: ['Autocomplete: it predicts the next word', 'A calculator', 'A filing cabinet'], answer: 0, why: 'Instruction-tuned models follow instructions. Dialogue-tuned models hold a back and forth conversation.' },
      { at: 716, q: 'In the tennis ball problem, when is the model more likely to be right?', choices: ['When it answers instantly', 'When it first writes out its reasoning', 'When you ask in capital letters'], answer: 1, why: 'This is chain of thought. Explaining the steps first leads to a better final answer.' } ] },
    { t: 'pick', c: 'llm', q: 'The chat assistants you use every day are which type of model?', choices: ['Generic', 'Instruction tuned only', 'Dialogue tuned'], keep: true, answer: 2,
      why: 'They are trained to hold a conversation, which is a special case of following instructions.' },
    { t: 'pick', c: 'pthink', q: 'Roger has 5 tennis balls and buys 2 cans of 3. Which prompt is more likely to get the right answer?', choices: ['Answer with one number only.', 'Work through it step by step, then give the answer.'], answer: 1,
      why: 'Letting the model reason first makes the final answer more reliable.' },
    { t: 'pick', c: 'llmdev', q: 'When is prompt engineering necessary, according to the lesson?', choices: ['Always', 'Never', 'When you need a high degree of accuracy or performance'], keep: true, answer: 2,
      why: 'Prompt design is essential every time. The extra engineering is for demanding jobs.' },
  ] },

  /* ------------------------------------------------------------ 1 */
  { n: 6, title: 'First lines', goal: 'Your first code. Enough to read what an AI writes for you.', video: 'mosh_py',
    builds: 'Business card', steps: [
    { t: 'watch', vid: 'mosh_py', start: 236, end: 330, title: 'Your first Python program',
      note: 'He types in an app called PyCharm. You type right here in Code Lab. Nothing to install.', stops: [
      { at: 297, q: 'What goes around text in Python?', choices: ['Quotes', 'Nothing', 'A colon'], answer: 0, why: 'Text always sits inside quotes, like "Hello World".' } ] },
    { t: 'blank', c: 'print', code: '____("Hello World")', choices: ['say', 'print', 'write'], answer: 1,
      why: 'print is the command that shows something on the screen.' },
    { t: 'write', c: 'print', title: 'Say something',
      prompt: 'Make Python print this exact line:\n\nI am learning Python',
      starter: '', trials: [{ out: 'I am learning Python' }],
      hints: ['The command is print, with the text inside brackets and quotes.', 'print("...") with the sentence between the quotes.'],
      solution: 'print("I am learning Python")' },
    { t: 'predict', c: 'strings', code: 'print("2 + 3")', choices: ['5', '2 + 3', 'An error'], answer: 1,
      why: 'Quotes make it text. Python prints text exactly as written and does no math on it.' },
    { t: 'write', c: 'repeat', title: 'Repeat text',
      prompt: 'Print a line of 10 stars. Use * to repeat one star, like the video did.',
      starter: '', trials: [{ out: '**********' }],
      hints: ['Text times a number repeats it.', 'print("*" * 10)'], solution: 'print("*" * 10)' },
    { t: 'watch', vid: 'mosh_py', start: 330, end: 548, title: 'Variables', stops: [
      { at: 402, q: 'age = 20. What does print(age) show?', choices: ['age', '20', 'An error'], answer: 1, why: 'With no quotes, Python looks inside the variable and shows its value.' },
      { at: 499, q: 'first_name = "Mosh". Why the quotes?', choices: ['Because Mosh is text', 'Because it is a name of a person', 'They are optional'], answer: 0, why: 'Text needs quotes. Numbers and True or False do not.' } ] },
    { t: 'blank', c: 'variables', code: 'price ____ 10\nprint(price)', choices: ['==', ':', '='], answer: 2,
      why: 'One = sign stores the value on the right in the name on the left.' },
    { t: 'predict', c: 'variables', code: 'age = 20\nage = 30\nprint(age)', choices: ['20', '30', '2030', 'An error'], answer: 1,
      why: 'A variable holds one value. The second line replaced 20 with 30.' },
    { t: 'write', c: 'variables', title: 'A patient record',
      prompt: 'A hospital checks in a patient named John Smith. He is 20 years old and is a new patient.\n\nMake three variables:\nfull_name (text)\nage (a number)\nis_new (True or False)',
      starter: '',
      check: `assert 'full_name' in globals(), "Make a variable called full_name."
assert isinstance(full_name, str), "full_name should be text, so it needs quotes."
assert full_name == "John Smith", 'full_name should be "John Smith".'
assert 'age' in globals(), "Make a variable called age."
assert not isinstance(age, str), "age is a number, so no quotes around 20."
assert age == 20, "age should be 20."
assert 'is_new' in globals(), "Make a variable called is_new."
assert not isinstance(is_new, str), "True with quotes is just text. Write True with no quotes."
assert is_new is True, "is_new should be True, with a capital T."`,
      hints: ['Name, one = sign, then the value.', 'Text needs quotes. 20 and True do not.'],
      solution: 'full_name = "John Smith"\nage = 20\nis_new = True' },
    { t: 'fix', c: 'names', title: 'Find the bug',
      prompt: 'This should print Sam. Run it, read the error, then fix it.',
      starter: 'first_name = "Sam"\nprint(First_name)', trials: [{ out: 'Sam' }],
      hints: ['Read the name in the error letter by letter.', 'Capital letters matter. first_name and First_name are different.'],
      solution: 'first_name = "Sam"\nprint(first_name)' },
    { t: 'order', c: 'variables', title: 'Put it in order',
      prompt: 'Make it print Newark. A variable has to exist before you use it.',
      lines: ['city = "Newark"', 'print(city)'], trials: [{ out: 'Newark' }] },
    { t: 'project', c: 'variables', title: 'Business card',
      prompt: 'Build a business card.\n\n1. Make three variables: name, role, city. Use your own.\n2. Print a border of 20 equals signs.\n3. Print name, role and city, one per line.\n4. Print the border again.',
      starter: '# Business card\n',
      check: `for v in ('name', 'role', 'city'):
    assert v in globals(), "Make a variable called " + v + "."
    assert isinstance(globals()[v], str) and globals()[v].strip(), v + " should be text, in quotes."
lines = [l.rstrip() for l in out.splitlines() if l.strip()]
assert len(lines) >= 5, "Print 5 lines: border, name, role, city, border. You printed " + str(len(lines)) + "."
assert lines[0] == "=" * 20, "The first line should be 20 equals signs. Try \\"=\\" * 20."
assert lines[-1] == "=" * 20, "The last line should be the border again."
assert lines[1:4] == [name, role, city], "Between the borders print name, then role, then city, using the variables."`,
      hints: ['The border is "=" * 20 inside print.', 'Print a variable with its name and no quotes: print(name)'],
      solution: 'name = "Ana Diaz"\nrole = "Junior Developer"\ncity = "Newark"\nprint("=" * 20)\nprint(name)\nprint(role)\nprint(city)\nprint("=" * 20)' },
  ] },

  /* ------------------------------------------------------------ 2 */
  { n: 7, title: 'Text and input', goal: 'How programs take in information, and why AI code sometimes crashes on it.', video: 'mosh_py',
    builds: 'Sign-up form', steps: [
    { t: 'watch', vid: 'mosh_py', start: 548, end: 648, title: 'Receiving input', stops: [
      { at: 623, q: 'What does input() give back?', choices: ['Nothing', 'What the person typed', 'Always a number'], answer: 1, why: 'input() waits, then hands back whatever was typed, so you can store it in a variable.' } ] },
    { t: 'blank', c: 'input', code: 'name = ____("What is your name? ")\nprint("Hi " + name)', inputs: ['Ana'], choices: ['print', 'ask', 'input'], answer: 2,
      why: 'input() asks the question and gives back the answer.' },
    { t: 'write', c: 'input', title: 'Ask and answer',
      prompt: 'Ask the person for their name with input(). Then print Hello and their name, like:\n\nHello Ana\n\nThe app types the answers for you when you run it.',
      starter: '', trials: [{ inputs: ['Ana'], out: 'Hello Ana' }, { inputs: ['Lee'], out: 'Hello Lee' }],
      hints: ['Save the answer: name = input("What is your name? ")', 'Join text with +. Remember the space after Hello.'],
      solution: 'name = input("What is your name? ")\nprint("Hello " + name)' },
    { t: 'watch', vid: 'mosh_py', start: 648, end: 906, title: 'Type conversion',
      note: 'He ends with an exercise. You do it right after this, here.', stops: [
      { at: 748, q: 'Why did 2020 - birth_year crash?', choices: ['birth_year is text, not a number', '2020 is too big', 'A quote is missing'], answer: 0, why: 'input() always gives back text. Python cannot subtract text from a number.' },
      { at: 862, q: 'What does int("1982") give you?', choices: ['The text 1982', 'The number 1982', 'An error'], answer: 1, why: 'int() turns text that looks like a whole number into a real number.' } ] },
    { t: 'blank', c: 'convert', code: 'birth_year = input("Birth year: ")\nage = 2026 - ____(birth_year)\nprint(age)', inputs: ['1990'], choices: ['str', 'int', 'text'], answer: 1,
      why: 'int() turns the typed text into a number so the math works.' },
    { t: 'predict', c: 'convert', code: 'x = "5"\nprint(x + x)', choices: ['10', '55', 'An error'], answer: 1,
      why: 'With quotes, 5 is text. + on two pieces of text glues them together.' },
    { t: 'fix', c: 'convert', title: 'Text is not a number',
      prompt: 'This should print how old the person turns in 2026. It crashes. Fix it.',
      starter: 'birth_year = input("Birth year: ")\nage = 2026 - birth_year\nprint(age)',
      trials: [{ inputs: ['1990'], out: '36' }, { inputs: ['2001'], out: '25' }],
      hints: ['input() always gives back text.', 'Wrap it: int(birth_year)'],
      solution: 'birth_year = input("Birth year: ")\nage = 2026 - int(birth_year)\nprint(age)' },
    { t: 'write', c: 'convert', title: 'Add two numbers',
      prompt: 'Ask for a first number, then a second number. Print their sum. It has to work with decimals too.',
      starter: '', trials: [{ inputs: ['10', '20.5'], out: '30.5' }, { inputs: ['1.5', '2'], out: '3.5' }],
      hints: ['Two input() calls, two variables.', 'float() turns text into a number that can have decimals.'],
      solution: 'first = float(input("First: "))\nsecond = float(input("Second: "))\nprint(first + second)' },
    { t: 'watch', vid: 'mosh_py', start: 1129, end: 1421, title: 'Strings', stops: [
      { at: 1246, q: 'After course.upper() runs, what is inside course?', choices: ['The upper case text', 'The same text as before', 'Nothing'], answer: 1, why: 'upper() gives you a new copy. The original does not change.' },
      { at: 1322, q: 'What does find() give back?', choices: ['True or False', 'The text it found', 'A position number'], answer: 2, why: 'find() tells you where the text starts. Counting starts at 0.' } ] },
    { t: 'predict', c: 'methods', code: 'course = "Python for Beginners"\nprint(course.replace("for", "4"))',
      choices: ['Python for Beginners', 'Python 4 Beginners', '4'], answer: 1,
      why: 'replace swaps one piece of text for another and gives you the new text.' },
    { t: 'write', c: 'methods', title: 'Clean an email',
      prompt: 'A variable called email already exists. People type it messy.\n\n1. Print it in lower case.\n2. On the next line, print whether it contains an @ sign (True or False).',
      starter: '# email already exists\n',
      trials: [{ given: { email: 'ANA@Mail.com' }, out: 'ana@mail.com\nTrue' }, { given: { email: 'NoSign.com' }, out: 'nosign.com\nFalse' }],
      hints: ['email.lower() gives the lower case copy.', 'print("@" in email)'],
      solution: 'print(email.lower())\nprint("@" in email)' },
    { t: 'order', c: 'convert', title: 'Put it in order',
      prompt: 'The person types 1990. Make it print Age: 36.',
      lines: ['year = input("Birth year: ")', 'age = 2026 - int(year)', 'print("Age: " + str(age))'], trials: [{ inputs: ['1990'], out: 'Age: 36' }] },
    { t: 'project', c: 'convert', title: 'Sign-up form',
      prompt: 'Build a sign-up form.\n\n1. Ask for a name, then a birth year.\n2. Print three lines, like this for Ana born in 1990:\n\nName: ANA\nAge: 36\nUsername: ana36\n\nAge is 2026 minus the birth year. The username is the lower case name with the age stuck on the end.',
      starter: '# Sign-up form\n',
      trials: [{ inputs: ['Ana', '1990'], out: 'Name: ANA\nAge: 36\nUsername: ana36' }, { inputs: ['Marcus', '2001'], out: 'Name: MARCUS\nAge: 25\nUsername: marcus25' }],
      hints: ['Turn the year into a number with int() before the subtraction.', 'To glue a number onto text, turn it back into text: str(age)'],
      solution: 'name = input("Name: ")\nyear = int(input("Birth year: "))\nage = 2026 - year\nprint("Name: " + name.upper())\nprint("Age: " + str(age))\nprint("Username: " + name.lower() + str(age))' },
  ] },

  /* ------------------------------------------------------------ 3 */
  { n: 8, title: 'Numbers and choices', goal: 'How code makes decisions. Most bugs in AI code hide here.', video: 'mosh_py',
    builds: 'Tip splitter', steps: [
    { t: 'watch', vid: 'mosh_py', start: 1421, end: 1631, title: 'Arithmetic and order of operations', stops: [
      { at: 1497, q: '10 % 3 gives what is left over after dividing. What is it?', choices: ['3', '1', '3.33'], answer: 1, why: '3 goes into 10 three times, with 1 left over.' },
      { at: 1562, q: 'x = 10, then x += 3. What is x now?', choices: ['3', '10', '13'], answer: 2, why: 'x += 3 is short for x = x + 3.' } ] },
    { t: 'predict', c: 'math', code: 'print(10 + 3 * 2)', choices: ['26', '16', '15'], answer: 1,
      why: 'Multiplication happens before addition: 3 * 2 is 6, then 10 + 6.' },
    { t: 'predict', c: 'math', code: 'print(10 // 3)\nprint(10 % 3)', choices: ['3 then 1', '3.33 then 1', '3 then 0.33'], answer: 0,
      why: '// divides and drops the decimals. % gives what is left over.' },
    { t: 'write', c: 'math', title: 'An order total',
      prompt: 'price and qty already exist.\n\n1. Make total: price times qty.\n2. Take a 5 dollar coupon off total.\n3. Print total.',
      starter: '# price and qty already exist\n',
      trials: [{ given: { price: 20, qty: 3 }, out: '55' }, { given: { price: 8, qty: 2 }, out: '11' }],
      hints: ['total = price * qty', 'total -= 5 takes 5 off.'], solution: 'total = price * qty\ntotal -= 5\nprint(total)' },
    { t: 'watch', vid: 'mosh_py', start: 1631, end: 1866, title: 'Comparisons and logic', stops: [
      { at: 1727, q: 'Which one asks "are these two equal?"', choices: ['=', '==', '=>'], answer: 1, why: 'Two equals signs compare. One equals sign stores a value.' },
      { at: 1802, q: 'With and, when is the whole thing True?', choices: ['When both sides are true', 'When one side is true', 'Always'], answer: 0, why: 'and needs both. or needs at least one.' } ] },
    { t: 'predict', c: 'logic', code: 'price = 25\nprint(price > 10 and price < 20)', choices: ['True', 'False', '25'], answer: 1,
      why: 'and needs both sides true. 25 is more than 10, but it is not less than 20.' },
    { t: 'watch', vid: 'mosh_py', start: 1866, end: 2176, title: 'If statements', stops: [
      { at: 2003, q: 'How does Python know which lines belong to the if?', choices: ['They are moved in (indented)', 'They are inside curly braces', 'They come after a blank line'], answer: 0, why: 'Indented lines are the block. A line back at the edge is outside it.' },
      { at: 2110, q: 'What is elif for?', choices: ['To repeat a line', 'To check another condition when the first was false', 'To end the program'], answer: 1, why: 'elif means "else if". Python checks it only when the tests above it were false.' } ] },
    { t: 'blank', c: 'ifs', code: 'temperature = 35\nif temperature > 30____\n    print("Hot")', choices: [';', ':', ' then'], answer: 1,
      why: 'Every if line ends with a colon. The block under it is indented.' },
    { t: 'order', c: 'ifs', title: 'Put it in order',
      prompt: 'score already exists. Print Pass for 70 or more, and Try again for less.',
      lines: ['if score >= 70:', '    print("Pass")', 'else:', '    print("Try again")'],
      trials: [{ given: { score: 80 }, out: 'Pass' }, { given: { score: 50 }, out: 'Try again' }] },
    { t: 'write', c: 'ifs', title: 'Weather report',
      prompt: 'temperature already exists. Print one line:\n\nmore than 30: It\'s a hot day\nmore than 20: It\'s a nice day\nmore than 10: It\'s a bit cold\nanything else: It\'s cold\n\nThen always print Done on its own line.',
      starter: '# temperature already exists\n',
      trials: [{ given: { temperature: 35 }, out: "It's a hot day\nDone" }, { given: { temperature: 25 }, out: "It's a nice day\nDone" },
               { given: { temperature: 15 }, out: "It's a bit cold\nDone" }, { given: { temperature: 5 }, out: "It's cold\nDone" }],
      hints: ['Start with if temperature > 30: and indent the print under it.', 'Use elif for the next two tests and else for the last. Done goes back at the edge.'],
      solution: 'if temperature > 30:\n    print("It\'s a hot day")\nelif temperature > 20:\n    print("It\'s a nice day")\nelif temperature > 10:\n    print("It\'s a bit cold")\nelse:\n    print("It\'s cold")\nprint("Done")' },
    { t: 'fix', c: 'ifs', title: 'Two bugs',
      prompt: 'age already exists. This should print Adult for 18 and up, and Minor below that. There are two mistakes.',
      starter: 'if age => 18:\n    print("Adult")\nelse\n    print("Minor")',
      trials: [{ given: { age: 18 }, out: 'Adult' }, { given: { age: 40 }, out: 'Adult' }, { given: { age: 10 }, out: 'Minor' }],
      hints: ['"At least" is written >= with the arrow first.', 'Every if, elif and else line ends with a colon.'],
      solution: 'if age >= 18:\n    print("Adult")\nelse:\n    print("Minor")' },
    { t: 'project', c: 'ifs', title: 'Tip splitter',
      prompt: 'Friends split a restaurant bill. bill, tip_percent and people already exist.\n\n1. Work out what each person pays: the bill plus the tip, divided by people.\n2. Round it to 2 decimals with round(number, 2).\n3. Print it like: Each pays: 36.0\n4. If each person pays more than 50, print Big night. Otherwise print Easy night.',
      starter: '# bill, tip_percent and people already exist\n',
      trials: [{ given: { bill: 120, tip_percent: 20, people: 4 }, out: 'Each pays: 36.0\nEasy night' },
               { given: { bill: 300, tip_percent: 18, people: 3 }, out: 'Each pays: 118.0\nBig night' },
               { given: { bill: 90, tip_percent: 10, people: 2 }, out: 'Each pays: 49.5\nEasy night' }],
      hints: ['The tip is bill * tip_percent / 100.', 'each = round((bill + tip) / people, 2), then print("Each pays: " + str(each))'],
      solution: 'tip = bill * tip_percent / 100\neach = round((bill + tip) / people, 2)\nprint("Each pays: " + str(each))\nif each > 50:\n    print("Big night")\nelse:\n    print("Easy night")' },
  ] },

  /* ------------------------------------------------------------ 4 */
  { n: 9, title: 'Lists and loops', goal: 'How code handles many things at once.', video: 'mosh_py',
    builds: 'Setlist timer', steps: [
    { t: 'watch', vid: 'mosh_py', start: 2506, end: 2711, title: 'While loops', stops: [
      { at: 2592, q: 'What happens if you forget i = i + 1?', choices: ['The loop runs once', 'The loop never ends', 'Python fixes it'], answer: 1, why: 'The test stays true forever, so the loop never stops. Something inside must change i.' } ] },
    { t: 'blank', c: 'whiles', code: 'i = 1\nwhile i <= 3:\n    print(i)\n    i = i ____ 1', choices: ['+', '-', '*'], answer: 0,
      why: 'Adding 1 each time moves i toward 3, so the loop can end.' },
    { t: 'predict', c: 'whiles', code: 'i = 1\nwhile i <= 3:\n    print(i * "*")\n    i = i + 1',
      choices: ['*\n**\n***', '***\n***\n***', '1\n2\n3'], answer: 0,
      why: 'i goes 1, 2, 3. Each time it prints that many stars, then adds 1.' },
    { t: 'write', c: 'whiles', title: 'Countdown',
      prompt: 'start already exists. Count down from start to 1, one number per line, then print Go.',
      starter: '# start already exists\n',
      trials: [{ given: { start: 3 }, out: '3\n2\n1\nGo' }, { given: { start: 1 }, out: '1\nGo' }, { given: { start: 5 }, out: '5\n4\n3\n2\n1\nGo' }],
      hints: ['while start >= 1: then print it and take 1 off.', 'Go is printed after the loop, back at the edge.'],
      solution: 'while start >= 1:\n    print(start)\n    start = start - 1\nprint("Go")' },
    { t: 'watch', vid: 'mosh_py', start: 2711, end: 3136, title: 'Lists and list methods', stops: [
      { at: 2842, q: 'names[0] gives you which item?', choices: ['The first', 'The second', 'The last'], answer: 0, why: 'Positions start at 0, so [0] is the first item.' },
      { at: 2987, q: 'numbers.append(6) puts 6 where?', choices: ['At the start', 'At the end', 'In place of the last item'], answer: 1, why: 'append always adds to the end of the list.' } ] },
    { t: 'blank', c: 'listops', code: 'cart = ["eggs"]\ncart.____("milk")\nprint(cart)', choices: ['add', 'push', 'append'], answer: 2,
      why: 'In Python the tool that adds to the end of a list is called append.' },
    { t: 'predict', c: 'lists', code: 'names = ["John", "Bob", "Mosh", "Sam"]\nprint(names[-1])', choices: ['John', 'Sam', 'An error'], answer: 1,
      why: 'Positions start at 0 from the front. Negative numbers count from the end, so -1 is the last item.' },
    { t: 'write', c: 'listops', title: 'Shopping cart',
      prompt: 'cart already exists and is a list.\n\n1. Add "milk" to the end.\n2. Print the cart.\n3. Print how many items are in it.',
      starter: '# cart already exists\n',
      trials: [{ given: { cart: ['eggs'] }, out: "['eggs', 'milk']\n2" }, { given: { cart: ['rice', 'beans', 'salt'] }, out: "['rice', 'beans', 'salt', 'milk']\n4" }],
      hints: ['cart.append("milk")', 'len(cart) counts the items.'], solution: 'cart.append("milk")\nprint(cart)\nprint(len(cart))' },
    { t: 'watch', vid: 'mosh_py', start: 3136, end: 3463, title: 'For loops and range', stops: [
      { at: 3217, q: 'In "for item in numbers:", what is item?', choices: ['The whole list', 'Each item, one at a time', 'How many items there are'], answer: 1, why: 'The loop hands you the next item each time around.' },
      { at: 3392, q: 'range(5) gives which numbers?', choices: ['1 to 5', '0 to 4', 'Only 5'], answer: 1, why: 'range starts at 0 and stops before the number you give it.' } ] },
    { t: 'order', c: 'total', title: 'Put it in order',
      prompt: 'prices already exists. Add the prices up and print the total once.',
      lines: ['total = 0', 'for price in prices:', '    total = total + price', 'print(total)'],
      trials: [{ given: { prices: [4, 10, 2] }, out: '16' }] },
    { t: 'predict', c: 'range', code: 'for n in range(5, 10, 2):\n    print(n)', choices: ['5\n7\n9', '5\n6\n7\n8\n9', '5\n10\n2'], answer: 0,
      why: 'range(start, stop, step): begin at 5, jump by 2, stop before 10.' },
    { t: 'write', c: 'total', title: 'Add up prices',
      prompt: 'prices already exists and is a list of numbers. Use a for loop to add them up, then print the total once.',
      starter: '# prices already exists\n',
      trials: [{ given: { prices: [4, 10, 2] }, out: '16' }, { given: { prices: [7] }, out: '7' }, { given: { prices: [1.5, 2.5] }, out: '4.0' }],
      hints: ['Start with total = 0 before the loop.', 'Inside the loop: total = total + price. Print after the loop.'],
      solution: 'total = 0\nfor price in prices:\n    total = total + price\nprint(total)' },
    { t: 'fix', c: 'total', title: 'It prints too much',
      prompt: 'prices already exists. This should print only the final total. It prints a line for every item. Fix it.',
      starter: 'total = 0\nfor price in prices:\n    total = total + price\n    print(total)',
      trials: [{ given: { prices: [4, 10, 2] }, out: '16' }, { given: { prices: [3, 3] }, out: '6' }],
      hints: ['Indented lines run once per item.', 'Move print back to the edge so it runs after the loop.'],
      solution: 'total = 0\nfor price in prices:\n    total = total + price\nprint(total)' },
    { t: 'project', c: 'fors', title: 'Setlist timer',
      prompt: 'A DJ plans a set. lengths already exists: a list with the minutes of each song.\n\n1. Print one line per song: Song 1: 3.5 min\n2. Print the total: Total: 12.0 min\n3. If the total is more than 60, print Too long for the set.',
      starter: '# lengths already exists\n',
      trials: [{ given: { lengths: [3.5, 4, 4.5] }, out: 'Song 1: 3.5 min\nSong 2: 4 min\nSong 3: 4.5 min\nTotal: 12.0 min' },
               { given: { lengths: [30, 35] }, out: 'Song 1: 30 min\nSong 2: 35 min\nTotal: 65 min\nToo long for the set' }],
      hints: ['Keep two counters before the loop: number = 1 and total = 0.', 'Build each line with str(): "Song " + str(number) + ": " + str(length) + " min"'],
      solution: 'number = 1\ntotal = 0\nfor length in lengths:\n    print("Song " + str(number) + ": " + str(length) + " min")\n    total = total + length\n    number = number + 1\nprint("Total: " + str(total) + " min")\nif total > 60:\n    print("Too long for the set")' },
  ] },

  /* ------------------------------------------------------------ 5 */
  { n: 10, title: 'Functions', goal: 'The building block of every app an AI will write for you.', video: 'corey_fn',
    builds: 'Unit converter', steps: [
    { t: 'watch', vid: 'corey_fn', start: 0, end: 425, title: 'Writing and running functions', stops: [
      { at: 100, q: 'What makes a function actually run?', choices: ['Writing def', 'Its name followed by brackets', 'Saving the file'], answer: 1, why: 'def only creates it. hello_func() with brackets runs it.' },
      { at: 302, q: 'What does return do?', choices: ['Shows a value on the screen', 'Hands a value back to the code that called the function', 'Stops the whole program'], answer: 1, why: 'return gives the result back, so you can store it or use it.' } ] },
    { t: 'blank', c: 'def', code: '____ greet():\n    return "Hello"\n\nprint(greet())', choices: ['function', 'def', 'make'], answer: 1,
      why: 'def is short for define. It starts every function.' },
    { t: 'predict', c: 'returns', code: 'def double(n):\n    return n * 2\n\nprint(double(4) + 1)', choices: ['8', '9', '41'], answer: 1,
      why: 'double(4) hands back 8. Then 8 + 1 is 9.' },
    { t: 'write', c: 'def', title: 'A greeting function',
      prompt: 'Write a function called greet that takes a name and returns a greeting like:\n\nHello, Ana!',
      starter: '',
      check: `assert 'greet' in globals() and callable(greet), "Define a function called greet."
r = greet("Ana")
assert r is not None, "greet printed or did nothing. It has to return the text."
assert r == "Hello, Ana!", 'greet("Ana") should return "Hello, Ana!" but returned ' + repr(r)
assert greet("Lee") == "Hello, Lee!", "It should work for any name, not only Ana."`,
      hints: ['def greet(name): then an indented line.', 'return "Hello, " + name + "!"'],
      solution: 'def greet(name):\n    return "Hello, " + name + "!"' },
    { t: 'predict', c: 'returns', code: 'def hello():\n    print("hi")\n\nx = hello()\nprint(x)', choices: ['hi\nhi', 'hi\nNone', 'hi'], answer: 1,
      why: 'The function prints hi but returns nothing. A function with no return gives back None.' },
    { t: 'fix', c: 'returns', title: 'It shows, but does not give back',
      prompt: 'add_tax should give back the price with 8% tax so other code can use it. Right now the total comes out empty. Fix the function.',
      starter: 'def add_tax(price):\n    print(price * 1.08)\n\ntotal = add_tax(100)\nprint("Total is", total)',
      check: `r = add_tax(100)
assert r is not None, "add_tax still gives back nothing. Swap print for return."
assert abs(r - 108) < 0.001, "add_tax(100) should return 108.0 but returned " + repr(r)`,
      hints: ['print shows a value. return hands it back.', 'Change print(price * 1.08) to return price * 1.08'],
      solution: 'def add_tax(price):\n    return price * 1.08\n\ntotal = add_tax(100)\nprint("Total is", total)' },
    { t: 'watch', vid: 'corey_fn', start: 425, end: 612, title: 'Inputs and defaults', stops: [
      { at: 522, q: 'What is a parameter?', choices: ['An input the function receives', 'The value it gives back', 'The name of the function'], answer: 0, why: 'Parameters are the names in the brackets. They hold whatever is passed in.' } ] },
    { t: 'order', c: 'params', title: 'Put it in order',
      prompt: 'Make it print 5.',
      lines: ['def add(a, b):', '    return a + b', 'print(add(2, 3))'], trials: [{ out: '5' }] },
    { t: 'write', c: 'params', title: 'Two inputs',
      prompt: 'Write a function called area that takes width and height and returns width times height.',
      starter: '',
      check: `assert 'area' in globals() and callable(area), "Define a function called area."
assert area(3, 4) == 12, "area(3, 4) should return 12 but returned " + repr(area(3, 4))
assert area(10, 0.5) == 5, "area(10, 0.5) should return 5."`,
      hints: ['Two names in the brackets, with a comma: def area(width, height):', 'return width * height'],
      solution: 'def area(width, height):\n    return width * height' },
    { t: 'write', c: 'def', title: 'A grading function',
      prompt: 'Write a function called grade that takes a score and returns a letter:\n\n90 and up: A\n80 and up: B\n70 and up: C\nanything else: F',
      starter: '',
      check: `assert 'grade' in globals() and callable(grade), "Define a function called grade."
for s, want in ((95, "A"), (90, "A"), (85, "B"), (70, "C"), (12, "F")):
    got = grade(s)
    assert got is not None, "grade has to return the letter, not print it."
    assert got == want, "grade(" + str(s) + ") should return " + want + " but returned " + repr(got)`,
      hints: ['Inside the function use if, elif, else, like the weather report.', 'Each branch returns a letter: return "A"'],
      solution: 'def grade(score):\n    if score >= 90:\n        return "A"\n    elif score >= 80:\n        return "B"\n    elif score >= 70:\n        return "C"\n    else:\n        return "F"' },
    { t: 'project', c: 'def', title: 'Unit converter',
      prompt: 'Build a small converter library.\n\n1. miles_to_km(miles) returns miles times 1.609, rounded to 1 decimal.\n2. convert_all(distances) takes a list of miles and returns a new list with each one converted, using your first function.\n3. At the bottom, print convert_all([1, 5, 26.2]).',
      starter: '# Unit converter\n',
      check: `assert 'miles_to_km' in globals() and callable(miles_to_km), "Define miles_to_km."
assert miles_to_km(1) is not None, "miles_to_km has to return the number."
assert miles_to_km(1) == 1.6, "miles_to_km(1) should return 1.6 but returned " + repr(miles_to_km(1))
assert miles_to_km(10) == 16.1, "miles_to_km(10) should return 16.1 but returned " + repr(miles_to_km(10))
assert 'convert_all' in globals() and callable(convert_all), "Define convert_all."
r = convert_all([1, 10])
assert isinstance(r, list), "convert_all should return a list."
assert r == [1.6, 16.1], "convert_all([1, 10]) should return [1.6, 16.1] but returned " + repr(r)
assert convert_all([]) == [], "An empty list in should give an empty list back."
assert "[1.6, 8.0, 42.2]" in out, "Print convert_all([1, 5, 26.2]) at the bottom. It should show [1.6, 8.0, 42.2]."`,
      hints: ['round(miles * 1.609, 1) rounds to 1 decimal.', 'In convert_all: start with result = [], loop over distances, append miles_to_km(d), then return result.'],
      solution: 'def miles_to_km(miles):\n    return round(miles * 1.609, 1)\n\ndef convert_all(distances):\n    result = []\n    for d in distances:\n        result.append(miles_to_km(d))\n    return result\n\nprint(convert_all([1, 5, 26.2]))' },
  ] },

  /* ------------------------------------------------ the road ahead */
  { n: 11, title: 'AI coding tools', goal: 'Build real software by directing an AI coding agent.', video: 'cc_30',
    builds: 'An AI change you reviewed and corrected', steps: [
    { t: 'watch', vid: 'cc_30', start: 80, end: 172, title: 'What an AI coding agent is', nocode: true, note: 'This talk is for working engineers, by the person who created the tool. Some terms will be new. The questions stick to the ideas you need.', stops: [
      { at: 120, q: 'How is Claude Code different from earlier coding assistants?', choices: ['It completes one line at a time', 'It is agentic: it builds whole features, files and bug fixes', 'It only explains code'], answer: 1, why: 'Earlier tools finished the line you were typing. This one takes on a whole task.' },
      { at: 168, q: 'It opens to an empty prompt and does not push one way of working. Why?', choices: ['It is unfinished', 'It is a general tool, meant to be used however you work', 'It only does one thing'], answer: 1, why: 'That freedom is also why it can be hard to know where to start.' } ] },
    { t: 'pick', c: 'cc', q: 'Which task fits an agentic coding tool best?', choices: ['Finishing the word you are typing', 'Fixing a bug that touches several files', 'Changing your screen brightness'], answer: 1,
      why: 'It is built for whole tasks: features, functions, files and bugs.' },
    { t: 'watch', vid: 'cc_30', start: 252, end: 471, title: 'Start by asking questions', nocode: true, stops: [
      { at: 300, q: 'What does he recommend doing first with the tool?', choices: ['Have it write a huge feature', 'Ask it questions about the code', 'Delete old files'], answer: 1, why: 'Codebase questions are how new hires at Anthropic get started on day one.' },
      { at: 338, q: 'When you ask it about your code, where does your code go?', choices: ['It stays on your computer', 'Into a public index', 'Into an email'], answer: 0, why: 'There is no indexing step and no upload. That also means no setup and no waiting.' },
      { at: 442, q: 'What does he ask it every Monday?', choices: ['What did I ship this week?', 'What is the weather?', 'Who is on vacation?'], answer: 0, why: 'It reads the project history and gives him a summary of his own work.' } ] },
    { t: 'pick', c: 'cc', q: 'You open a project you have never seen. What is the best first prompt?', choices: ['Rewrite everything.', 'How is this project organized, and where does login happen?', 'Add 3,000 lines of new features.'], answer: 1,
      why: 'Asking questions teaches you the project and shows you what the tool can do, with nothing changed.' },
    { t: 'pick', c: 'cc', q: 'Why is asking questions a safe first step for a beginner?', choices: ['Nothing in the project gets changed while you learn what the tool can do', 'It is the hardest thing to do', 'It skips the need to understand anything'], answer: 0,
      why: 'You build a feel for what it handles alone and where it needs your help.' },
    { t: 'watch', vid: 'cc_30', start: 471, end: 589, title: 'Editing code: plan first', nocode: true, stops: [
      { at: 514, q: 'What tools does it work with?', choices: ['Hundreds of special tools', 'A small set: edit files, run commands, search', 'None'], answer: 1, why: 'You do not tell it which tool to use. You say what you want and it strings the steps together.' },
      { at: 558, q: 'What is the easiest way to get the result you want on a big change?', choices: ['Ask for all 3,000 lines at once', 'Ask it to think first: make a plan and get your approval before writing code', 'Ask twice'], answer: 1, why: 'Brainstorm, plan, approve, then build.' } ] },
    { t: 'pick', c: 'plan', q: 'Which prompt follows his advice?', choices: ['Build the whole checkout feature.', 'Before writing any code, propose a plan for the checkout feature and wait for my approval.'], answer: 1,
      why: 'A plan you approve first is the cheapest way to avoid a result you did not want.' },
    { t: 'pick', c: 'plan', q: 'You ask for a huge feature in one go, with no plan. What should you expect?', choices: ['It is always exactly right', 'Sometimes it works. Often it is not what you had in mind', 'It refuses'], answer: 1,
      why: 'The bigger the ask, the more a plan matters.' },
    { t: 'watch', vid: 'cc_30', start: 718, end: 872, title: 'Give it context', nocode: true, stops: [
      { at: 762, q: 'What does more context lead to?', choices: ['Slower typing', 'Smarter decisions', 'Nothing'], answer: 1, why: 'You carry a lot about your project in your head. The tool only knows what it is given.' },
      { at: 802, q: 'What is a CLAUDE.md file?', choices: ['A password file', 'Notes about your project that are read automatically at the start of every session', 'The app itself'], answer: 1, why: 'Put it in the project folder and share it with your team.' },
      { at: 832, q: 'Why keep that file short?', choices: ['Long files are not allowed', 'A long one uses up context', 'It looks nicer'], answer: 1, why: 'Keep the things anyone would need to know to work in the project, and little else.' } ] },
    { t: 'pick', c: 'ctxfile', q: 'What belongs in a project notes file for the AI?', choices: ['Your passwords', "How to run the project, the key files, and the team's conventions", 'The whole codebase pasted in'], answer: 1,
      why: 'Short, shared, and never secrets.' },
    { t: 'pick', c: 'ctxfile', q: 'You find yourself telling the AI the same rule in every session. What is the fix?', choices: ['Type faster', 'Write the rule once in the project notes file', 'Stop using the rule'], answer: 1,
      why: 'Anything you repeat belongs in the notes it reads automatically.' },
    { t: 'project', c: 'review', runFirst: true, title: 'Review the AI\'s change',
      prompt: 'You asked an AI coding tool: count the scores that are 70 or more.\n\nIt wrote the function below and said it was done. Run it. One check fails. Find what it got wrong and fix it.',
      starter: '# Written by an AI coding tool. You approve it or you fix it.\ndef count_passing(scores):\n    count = 0\n    for s in scores:\n        if s > 70:\n            count = count + 1\n    return count\n\nprint(count_passing([90, 80, 50]))\n',
      check: `assert 'count_passing' in globals() and callable(count_passing), "Keep the function called count_passing."
assert count_passing([90, 80, 50]) == 2, "count_passing([90, 80, 50]) should give 2 but gave " + repr(count_passing([90, 80, 50]))
assert count_passing([90, 70, 50]) == 2, "Check failed: count_passing([90, 70, 50]) should give 2 but gave " + repr(count_passing([90, 70, 50])) + ". You asked for 70 or more. What happens to a score of exactly 70?"
assert count_passing([]) == 0, "An empty list should give 0."`,
      hints: ['The example it printed has no score of exactly 70, so it looked fine. Try a list with a 70 in it.', 'More than 70 is written >. 70 or more is written >=.'],
      solution: 'def count_passing(scores):\n    count = 0\n    for s in scores:\n        if s >= 70:\n            count = count + 1\n    return count\n\nprint(count_passing([90, 80, 50]))' },
  ] },
  { n: 12, title: 'Vibe coding, done right', goal: 'Move fast with AI and still ship code you can trust.', video: 'vibe',
    builds: 'An AI-written function you tested and fixed', steps: [
    { t: 'watch', vid: 'vibe', start: 67, end: 181, title: 'What vibe coding really is', nocode: true, note: 'This is a talk for working engineers. Do not worry about every term. The questions cover the ideas that matter.', stops: [
      { at: 119, q: 'By his definition, what is the key part of vibe coding?', choices: ['Using AI to autocomplete your typing', 'Forgetting that the code even exists', 'Writing code faster by hand'], answer: 1, why: 'If you still review every line in a tight loop with the model, that is heavy AI use, but it is not vibe coding.' },
      { at: 174, q: 'Where did early vibe coding go well?', choices: ['Banking systems', 'Low-stakes things like games and side projects', 'Hospital software'], answer: 1, why: 'The wins were all low stakes. The problems showed up when people shipped real apps they did not understand.' } ] },
    { t: 'pick', c: 'vibe', q: 'You use AI to write code, and you read and approve every line. By his definition, is that vibe coding?', choices: ['Yes', 'No'], keep: true, answer: 1,
      why: 'That is a tight feedback loop with the code. Vibe coding means you stop looking at the code itself.' },
    { t: 'pick', c: 'vibe', q: 'First-time builders vibe coded whole apps without understanding them. What went wrong?', choices: ['Nothing, it all worked', 'Things like maxed-out API keys and people getting around the paywall', 'The apps were too slow to open'], answer: 1,
      why: 'When nobody understands the product, nobody notices the holes in it.' },
    { t: 'watch', vid: 'vibe', start: 286, end: 455, title: 'Verify without reading every line', nocode: true, stops: [
      { at: 301, q: 'To vibe code safely you forget the code exists, but you never forget what?', choices: ['That the product exists', 'Your password', 'The font'], answer: 0, why: 'You stop reading code, and you stay fully responsible for what the product does.' },
      { at: 402, q: "How does a manager check an expert's work without being an expert?", choices: ['By reading every detail', 'With tests, by using the result, and by spot checks they do understand', 'By trusting them completely'], answer: 1, why: 'A manager checks that tests pass. A product manager uses the product. A CEO spot-checks numbers they understand.' },
      { at: 449, q: 'So the safe approach is to find a layer that you can do what with?', choices: ['Ignore', 'Verify, without knowing the implementation underneath', 'Delete'], answer: 1, why: 'You need something you can check for yourself, even when you cannot read what is under it.' } ] },
    { t: 'pick', c: 'verify', q: 'An AI built you a sign-up page. You cannot read the code. What is the best check?', choices: ['Ask the AI if it works', 'Use it yourself: sign up, log in, try bad input, and run the tests', 'Count how many lines it wrote'], answer: 1,
      why: 'Verify what you can actually observe: the behavior of the product and tests that pass.' },
    { t: 'pick', c: 'verify', q: 'Is managing work you cannot fully read a brand new problem?', choices: ['Yes, AI created it', "No. Managers have checked experts' work this way for a very long time"], keep: true, answer: 1,
      why: 'He calls it a problem as old as civilization. The solutions already exist.' },
    { t: 'watch', vid: 'vibe', start: 455, end: 595, title: 'Where it is safe', nocode: true, stops: [
      { at: 494, q: 'What is the one thing you cannot yet verify without reading the code?', choices: ['Whether the button is blue', 'Tech debt: messy code that makes future changes hard', 'Whether it runs at all'], answer: 1, why: 'You can test behavior from the outside. You cannot see mess building up inside without reading it.' },
      { at: 552, q: 'What is a leaf node?', choices: ['The core that everything is built on', 'A part of the system that nothing else depends on', 'The database'], answer: 1, why: 'An end feature. If the code inside is messy, the mess stays there.' } ] },
    { t: 'pick', c: 'scope', q: 'Where is vibe coding safest?', choices: ['The core architecture everything is built on', 'An end feature that nothing else depends on', 'The login and payment system'], answer: 1,
      why: 'Leaf nodes. The trunk and main branches still need someone who deeply understands them.' },
    { t: 'pick', c: 'scope', q: 'Why is the core of a system risky to vibe code?', choices: ['It is boring', 'Other things get built on it and it keeps changing, so mess there spreads everywhere', 'It has no code'], answer: 1,
      why: 'That is the part that has to stay understandable and easy to change.' },
    { t: 'watch', vid: 'vibe', start: 595, end: 707, title: 'Be the product manager', nocode: true, stops: [
      { at: 654, q: 'When you vibe code, what role are you playing?', choices: ['A typist', 'A product manager for the AI', 'A spectator'], answer: 1, why: 'Ask what a new employee would need on day one: the requirements, the specs and the constraints.' },
      { at: 701, q: 'What does he build with the AI before any code gets written?', choices: ['A logo', 'A plan: what will change, which files, which patterns to follow', 'Nothing'], answer: 1, why: 'He spends 15 to 20 minutes gathering context into one plan, then says: go execute this plan.' } ] },
    { t: 'pick', c: 'pm', q: 'Which request sets the AI up to succeed?', choices: ['Add dark mode.', 'Add a dark mode switch to the settings page. Follow the existing theme file. Do not change the layout. Done means my choice is still there after a refresh.'], answer: 1,
      why: 'Requirements, constraints and a clear finish line. The same things a new teammate would need.' },
    { t: 'pick', c: 'pm', q: 'His advice: ask not what the AI can do for you, but what?', choices: ['What you can do for the AI', 'What it costs', 'What your boss thinks'], answer: 0,
      why: 'Your job is to feed it the context it needs to succeed.' },
    { t: 'project', c: 'verify', runFirst: true, title: 'Verify the AI\'s work',
      prompt: 'You asked an AI for a function that splits a bill evenly. It looks right.\n\nRun it. One check fails. Read which one, find the bug, and fix it.\n\nRule: money always has 2 decimals.',
      starter: '# Written by an AI. You are the one who signs off on it.\ndef split_bill(total, people):\n    return round(total / people)\n\nprint(split_bill(100, 4))\n',
      check: `assert 'split_bill' in globals() and callable(split_bill), "Keep the function called split_bill."
assert split_bill(100, 4) == 25, "split_bill(100, 4) should give 25 but gave " + repr(split_bill(100, 4))
assert split_bill(50, 3) == 16.67, "Check failed: split_bill(50, 3) should give 16.67 but gave " + repr(split_bill(50, 3)) + ". It worked for 100 and 4, and broke on a number that does not divide evenly."
assert split_bill(10, 4) == 2.5, "split_bill(10, 4) should give 2.5 but gave " + repr(split_bill(10, 4))`,
      hints: ['The first example divides evenly, so it hid the bug. Try split_bill(50, 3) yourself.', 'round(number) drops all the decimals. round(number, 2) keeps two.'],
      solution: 'def split_bill(total, people):\n    return round(total / people, 2)\n\nprint(split_bill(100, 4))' },
  ] },
  { n: 13, title: 'Agents and tools', goal: 'How AI uses tools and works in a loop on longer jobs.', video: 'agents', video2: 'mcp',
    builds: 'An agent with one tool', steps: [
    { t: 'watch', vid: 'agents', start: 35, end: 200, title: 'How an AI becomes an agent', nocode: true, stops: [
      { at: 63, q: 'What does an agent do that a single chat answer does not?', choices: ['It uses bigger words', 'It takes many steps and uses tools before giving a final answer', 'It answers instantly'], answer: 1, why: 'It works on open-ended problems: exploring, using tools, and taking many steps.' },
      { at: 114, q: 'Why did they focus on coding first?', choices: ['Coding is a basic skill that carries over into many other kinds of tasks', 'Coding is the easiest thing', 'Nobody asked for anything else'], answer: 0, why: 'A great coding agent can also plan, search and build all sorts of other things.' },
      { at: 192, q: 'Why would an agent write code to make a file instead of producing the file directly?', choices: ['It prefers code', 'Code does repetitive work faster and more reliably', 'It cannot write text'], answer: 1, why: 'Writing a short program that produces the result is often better than producing the result by hand.' } ] },
    { t: 'pick', c: 'agent', q: 'Which request needs an agent?', choices: ['What is the capital of France?', 'Research three competitors, open their websites, and build me a comparison table'], keep: true, answer: 1,
      why: 'The second needs many steps and tools: search, read, compare, then write.' },
    { t: 'pick', c: 'agent', q: 'You ask Claude for a spreadsheet and get a real file back. What most likely happened behind the scenes?', choices: ['It typed every cell by hand', 'It wrote a small program, ran it, and the program made the file', 'A person made it'], answer: 1,
      why: 'It writes code, the code runs, and the file comes out.' },
    { t: 'order', c: 'agent', title: 'A tiny agent loop',
      prompt: 'An agent works in a loop: take the next step, do it, repeat, then finish. Put this tiny agent in order.',
      lines: ['steps = ["search", "read", "answer"]', 'for step in steps:', '    print("Agent does: " + step)', 'print("Done")'],
      trials: [{ out: 'Agent does: search\nAgent does: read\nAgent does: answer\nDone' }] },
    { t: 'watch', vid: 'agents', start: 855, end: 1035, title: 'Keep it simple, and see what it sees', nocode: true, stops: [
      { at: 897, q: 'What goes wrong with overbuilt multi-agent systems?', choices: ['They finish too fast', 'The agents spend their time talking to each other instead of doing the task', 'They use no tools'], answer: 1, why: 'Like a company that gets too big: more communication overhead, less real work.' },
      { at: 952, q: 'His main tip: look at things from whose point of view?', choices: ["The agent's", "Your manager's", "The customer's"], answer: 0, why: 'Read exactly what the model receives. It only sees what you showed it.' },
      { at: 1015, q: 'Three separate tools just to read one chat message. Why is that a bad design?', choices: ['It is too fast', 'The model needs three calls to understand one thing', 'It uses too little data'], answer: 1, why: 'Design a tool around what its user needs to see, not as a copy of the technical plumbing.' } ] },
    { t: 'pick', c: 'simple', q: 'You are building your first agent. Where do you start?', choices: ['A team of ten agents', 'The simplest thing that could work, adding more only when you need it', 'The biggest model and every tool available'], answer: 1,
      why: 'Start simple. Complexity makes it hard to see what is going on.' },
    { t: 'pick', c: 'seeit', q: 'Your agent keeps failing a task. What is the first move?', choices: ['Add five more agents', 'Read the raw record of what it actually saw and did', 'Blame the model'], answer: 1,
      why: 'Go back to the transcript and the tool calls. Often the information it needed was never there.' },
    { t: 'watch', vid: 'mcp', start: 35, end: 193, title: 'What MCP is', nocode: true, stops: [
      { at: 102, q: 'At its simplest, what is MCP?', choices: ['A new AI model', 'A standard way to give context and tools to an AI application', 'A chat app'], answer: 1, why: 'It standardizes how data and tools from anywhere get handed to the model.' },
      { at: 152, q: 'In MCP, what are tools?', choices: ['Actions the model can take', 'Saved files', 'Prompt templates'], answer: 0, why: 'Tools are actions. Resources are data such as files. Prompts are templates.' },
      { at: 189, q: 'And what are MCP prompts?', choices: ['Secret instructions', 'Templates the user chooses to drop in, like a slash command', 'Error messages'], answer: 1, why: 'The user triggers them, and they save typing the same thing again.' } ] },
    { t: 'pick', c: 'mcp', q: 'A "send an email" action the AI can call. Which MCP piece is that?', choices: ['Tools', 'Resources', 'Prompts'], keep: true, answer: 0,
      why: 'Tools are actions the model can take out in the world.' },
    { t: 'pick', c: 'mcp', q: 'A folder of your documents the AI can read. Which MCP piece is that?', choices: ['Tools', 'Resources', 'Prompts'], keep: true, answer: 1,
      why: 'Resources are data: files, text, whatever context you want to give the model.' },
    { t: 'pick', c: 'mcp', q: 'A saved template you start with a slash command. Which MCP piece is that?', choices: ['Tools', 'Resources', 'Prompts'], keep: true, answer: 2,
      why: 'Prompts are templates the user chooses to put into the conversation.' },
    { t: 'project', c: 'tool', title: 'An agent with one tool',
      prompt: 'To a model, a tool is a function it can call. Build the smallest agent there is.\n\n1. The tool: a function called add_tool(a, b) that returns a plus b.\n2. The agent: a function called agent(a, b) that calls add_tool and returns a sentence like:\n\nThe answer is 7\n\n3. At the bottom, print agent(3, 4).',
      starter: '# An agent with one tool\n',
      check: `assert 'add_tool' in globals() and callable(add_tool), "Define the tool: a function called add_tool."
assert add_tool(3, 4) == 7, "add_tool(3, 4) should return 7 but returned " + repr(add_tool(3, 4))
assert 'agent' in globals() and callable(agent), "Define the agent: a function called agent."
r = agent(3, 4)
assert r is not None, "agent has to return the sentence, not print it."
assert r == "The answer is 7", "agent(3, 4) should return 'The answer is 7' but returned " + repr(r)
assert agent(10, 5) == "The answer is 15", "agent(10, 5) should return 'The answer is 15'. Is the agent really calling the tool?"
assert "The answer is 7" in out, "Print agent(3, 4) at the bottom."`,
      hints: ['The tool is two lines: def add_tool(a, b): then return a + b.', 'Inside agent: result = add_tool(a, b), then return "The answer is " + str(result)'],
      solution: 'def add_tool(a, b):\n    return a + b\n\ndef agent(a, b):\n    result = add_tool(a, b)\n    return "The answer is " + str(result)\n\nprint(agent(3, 4))' },
  ] },
  { n: 14, title: 'Ship it', goal: 'Put your projects on GitHub, where employers look.', video: 'gh_git', video2: 'gh_guide',
    gets: 'The Git basics to publish your portfolio', steps: [
    { t: 'watch', vid: 'gh_git', start: 40, end: 186, title: 'What Git is', nocode: true, stops: [
      { at: 100, q: 'What does version control do?', choices: ['Makes files smaller', 'Tracks changes to files over time', 'Runs your code'], answer: 1, why: 'One file with a full history, in place of resume, resume v2 and resume final.' },
      { at: 137, q: 'Where do you prepare changes before they are saved into history?', choices: ['The staging area', 'The trash', 'The cloud'], answer: 0, why: 'Working directory, then the staging area, then your local repository.' },
      { at: 183, q: 'What is a branch?', choices: ['A backup drive', 'A parallel version of your project', 'An error message'], answer: 1, why: 'Branches let you work on something without touching the main version.' } ] },
    { t: 'pick', c: 'git', q: 'You have resume, resume v2 and resume final as three files. What does Git replace that with?', choices: ['More folders', 'One file, plus a history of every change', 'Three PDFs'], answer: 1,
      why: 'You can see every change and go back to any earlier version.' },
    { t: 'pick', c: 'git', q: 'What is a pull request?', choices: ['A request to review changes and merge them from one branch into another', 'A way to delete a branch', 'A download button'], answer: 0,
      why: 'It is how changes get proposed, discussed and merged on a team.' },
    { t: 'watch', vid: 'gh_git', start: 352, end: 547, title: 'Your first commands, and Git versus GitHub', nocode: true, stops: [
      { at: 420, q: 'What does git init do?', choices: ['Uploads your files', 'Creates a new repository, so Git starts tracking the folder', 'Deletes the folder'], answer: 1, why: 'It is the first command you run in a new project.' },
      { at: 442, q: 'What does git add . do?', choices: ['Moves your changes into the staging area', 'Saves them forever', 'Sends them to GitHub'], answer: 0, why: 'Staging is the draft step before a commit.' },
      { at: 502, q: 'What does git commit -m do?', choices: ['Undoes your work', 'Saves the staged changes into history, with a message', 'Renames the file'], answer: 1, why: 'The message says what changed, for you and for anyone reading later.' },
      { at: 543, q: 'Are Git and GitHub the same thing?', choices: ['Yes', 'No. Git tracks changes. GitHub stores code online and lets people work together'], answer: 1, why: 'Git runs on your computer. GitHub is where the project lives in the cloud.' } ] },
    { t: 'order', c: 'git', title: 'A first commit',
      prompt: 'You made a new project folder. Put the three commands in the order you would run them.',
      lines: ['git init', 'git add .', 'git commit -m "first commit"'] },
    { t: 'pick', c: 'git', q: 'Which three commands will you use most often?', choices: ['git status, git add, git commit', 'git stop, git erase, git hide', 'git open, git close, git print'], answer: 0,
      why: 'Check what changed, stage it, save it.' },
    { t: 'pick', c: 'git', q: 'Your projects sit in the Portfolio tab and on your laptop. What puts them where an employer can open them?', choices: ['Renaming the folder', 'Pushing the repository to GitHub', 'Emailing yourself'], answer: 1,
      why: 'A remote repository on GitHub is the shared copy other people can see.' },
    { t: 'pick', c: 'git', q: 'You are not sure what state your project is in. Which command tells you?', choices: ['git status', 'git init', 'git commit'], answer: 0,
      why: 'It shows what changed, what is staged, and what Git is tracking.' },
  ] },
];

/* Extra quick checks for spaced review, so a review is never the same card twice in a row. */
const REVIEWS = [
  { c: 'print', code: 'print("Hi")\nprint("there")', choices: ['Hi there', 'Hi\nthere', 'Hithere'], answer: 1, why: 'Each print starts a new line.' },
  { c: 'strings', code: 'print("price")', choices: ['price', 'The value of price', 'An error'], answer: 0, why: 'In quotes it is plain text, not a variable.' },
  { c: 'repeat', code: 'print("ab" * 3)', choices: ['ab3', 'ababab', 'An error'], answer: 1, why: 'Text times a number repeats the text.' },
  { c: 'variables', code: 'a = 5\nb = a\na = 9\nprint(b)', choices: ['5', '9', 'a'], answer: 0, why: 'b got the value 5 at that moment. Changing a later does not change b.' },
  { c: 'names', code: 'total = 10\nprint(Total)', choices: ['10', 'Total', 'An error'], answer: 2, why: 'Total with a capital T was never made. Python stops with a NameError.' },
  { c: 'input', code: 'answer = input("Age? ")\n# the person types 30\nprint(answer + answer)', choices: ['60', '3030', 'An error'], answer: 1, why: 'input() always gives text, so + glues "30" and "30".' },
  { c: 'convert', code: 'print(int("7") + 1)', choices: ['71', '8', 'An error'], answer: 1, why: 'int turns the text "7" into the number 7.' },
  { c: 'convert', code: 'print("Age: " + 30)', choices: ['Age: 30', 'Age: + 30', 'An error'], answer: 2, why: 'Python will not glue text to a number. Use str(30).' },
  { c: 'methods', code: 'name = "Ana"\nname.upper()\nprint(name)', choices: ['ANA', 'Ana', 'An error'], answer: 1, why: 'upper() gives back a new copy. The original stays the same unless you save the result.' },
  { c: 'math', code: 'x = 10\nx += 3\nprint(x)', choices: ['10', '13', '3'], answer: 1, why: 'x += 3 means x = x + 3.' },
  { c: 'compare', code: 'print(5 == 5.0)', choices: ['True', 'False', 'An error'], answer: 0, why: '== asks "are these equal?". 5 and 5.0 are the same amount.' },
  { c: 'logic', code: 'print(not (3 > 2))', choices: ['True', 'False', '3'], answer: 1, why: '3 > 2 is True, and not flips it.' },
  { c: 'ifs', code: 'n = 50\nif n > 10:\n    print("A")\nelif n > 20:\n    print("B")\nelse:\n    print("C")', choices: ['A', 'B', 'A\nB'], answer: 0, why: 'Python runs the first test that is true, then skips the rest.' },
  { c: 'whiles', code: 'n = 0\nwhile n < 3:\n    n = n + 1\nprint(n)', choices: ['2', '3', '0\n1\n2'], answer: 1, why: 'The loop stops once n reaches 3. The print is outside, so it runs once.' },
  { c: 'lists', code: 'nums = [10, 20, 30]\nprint(nums[1])', choices: ['10', '20', '30'], answer: 1, why: 'Positions start at 0, so position 1 is the second item.' },
  { c: 'listops', code: 'a = [1, 2]\na.append(3)\nprint(len(a))', choices: ['2', '3', '6'], answer: 1, why: 'append added one item, so there are 3.' },
  { c: 'fors', code: 'for letter in "abc":\n    print(letter.upper())', choices: ['ABC', 'A\nB\nC', 'abc'], answer: 1, why: 'A for loop over text hands you one letter at a time.' },
  { c: 'range', code: 'for i in range(3):\n    print(i)', choices: ['1\n2\n3', '0\n1\n2', '3'], answer: 1, why: 'range(3) starts at 0 and stops before 3.' },
  { c: 'total', code: 'total = 0\nfor n in [2, 3]:\n    total = total + n\nprint(total)', choices: ['5', '2\n5', '3'], answer: 0, why: 'total grows inside the loop and prints once after it.' },
  { c: 'def', code: 'def hi():\n    print("hi")\n\nprint("start")', choices: ['hi\nstart', 'start', 'start\nhi'], answer: 1, why: 'Defining a function does not run it. Nothing called hi().' },
  { c: 'params', code: 'def greet(name="friend"):\n    return "Hi " + name\n\nprint(greet())', choices: ['Hi friend', 'Hi name', 'An error'], answer: 0, why: 'When no input is given, the default value is used.' },
];
