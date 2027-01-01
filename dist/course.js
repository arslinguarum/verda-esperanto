export const units = ["First steps", "Everyday life", "New horizons"];
export const grammar = {
  skribo: "Writing and pronunciation",
  pronomoj: "Pronouns",
  akuzativo: "The accusative",
  adjektivoj: "Adjectives",
  singularo_pluralo: "Singular and plural",
  demandoj_kaj_respondoj: "Questions and answers",
  tabelvortoj: "Table words",
  verboj: "Verbs",
};

function lesson(
  title,
  subtitle,
  image,
  topic,
  tip,
  sentences,
  question,
  choices,
) {
  return { title, subtitle, image, topic, tip, sentences, question, choices };
}
// The same lesson in another language, line by line.
export function reading(subtitle, tip, lines, question, ...choices) {
  return { subtitle, tip, lines, question, choices };
}
// Each set of choices starts with the correct answer. The reader varies its position.
export const lessons = [
  lesson(
    "Saluton, mondo!",
    "Hello, world!",
    0,
    "skribo",
    "Stress the next-to-last syllable. Say sa-LU-ton and MON-do. Each vowel has its own sound. The letter j sounds like the y in yes, so kaj rhymes with sky. The table shows the other letters that may be new to you.",
    [
      ["Saluton, mondo! Mi estas Marko.", "Hello, world! I’m Marko."],
      [
        "Mi loĝas en malgranda urbo apud lago.",
        "I live in a small town beside a lake.",
      ],
      [
        "La lago estas blua. La suno brilas.",
        "The lake is blue. The sun is shining.",
      ],
      ["Mi lernas Esperanton. Kaj vi?", "I’m learning Esperanto. And you?"],
      [
        "Ĉu vi ankaŭ lernas Esperanton? Bone!",
        "Are you learning Esperanto too? Good!",
      ],
      ["Ĝis revido, amiko!", "Goodbye, friend!"],
    ],
    "Where does Marko live?",
    ["In a town beside a lake", "In a big city", "On a boat"],
  ),
  lesson(
    "Nova amiko",
    "A new friend",
    9,
    "pronomoj",
    "Mi means I and vi means you, for one or more people. Add -a to show possession. Mi becomes mia (my), and vi becomes via (your).",
    [
      [
        "— Saluton! Mia nomo estas Marko. Kiu vi estas?",
        "“Hello! My name is Marko. Who are you?”",
      ],
      [
        "— Mi estas Leo. Mi estas nova en la urbo.",
        "“I’m Leo. I’m new in town.”",
      ],
      ["— Kiel vi fartas, Leo?", "“How are you, Leo?”"],
      ["— Tre bone, dankon! Kaj vi?", "“Very well, thank you! And you?”"],
      [
        "— Ankaŭ mi fartas bone. Jen mia amiko Tom.",
        "“I’m well too. Here’s my friend Tom.”",
      ],
      ["— Tre agrable, Tom!", "“Nice to meet you, Tom!”"],
    ],
    "Who is new in town?",
    ["Leo", "Marko", "Tom"],
  ),
  lesson(
    "En la kafejo",
    "At the café",
    10,
    "akuzativo",
    "The direct object takes -n. Kafo becomes kafon in Mi volas kafon (I want coffee). After estas you are identifying something, so the noun stays unchanged.",
    [
      [
        "Marko kaj Leo sidas en la kafejo.",
        "Marko and Leo are sitting in the café.",
      ],
      ["— Ĉu vi volas kafon aŭ teon?", "“Would you like coffee or tea?”"],
      [
        "— Mi volas teon kun citrono, mi petas.",
        "“I’d like tea with lemon, please.”",
      ],
      ["— Kaj mi volas kafon kun lakto.", "“And I’d like coffee with milk.”"],
      [
        "Jen la kafo kaj la teo. Leo trinkas la teon.",
        "Here are the coffee and tea. Leo drinks the tea.",
      ],
      [
        "— Dankon, Marko! La teo estas tre bona.",
        "“Thank you, Marko! The tea is very good.”",
      ],
    ],
    "What does Leo drink?",
    ["Tea with lemon", "Coffee with milk", "Water"],
  ),
  lesson(
    "Mia hejmo",
    "My home",
    11,
    "adjektivoj",
    "Adjectives end in -a. They can come before a noun (blanka domo) or describe it after estas (la domo estas blanka). Esperanto has no word for a or an. Put mal- before a word to form its opposite, so granda is big and malgranda is small.",
    [
      [
        "Mi loĝas en blanka domo kun mia familio.",
        "I live in a white house with my family.",
      ],
      [
        "La domo estas malgranda, sed bela.",
        "The house is small but beautiful.",
      ],
      ["Mia ĉambro estas granda kaj hela.", "My room is large and bright."],
      [
        "Apud la fenestro estas tablo kaj seĝo.",
        "By the window there is a table and a chair.",
      ],
      [
        "Sur la tablo estas libro. Sub la tablo dormas kato.",
        "There’s a book on the table. A cat is sleeping under the table.",
      ],
      [
        "Ĝi estas nigra. Ĝia nomo estas Nokto.",
        "It’s black. Its name is Nokto (Night).",
      ],
    ],
    "Where is the cat?",
    ["Under the table", "On the chair", "By the door"],
  ),
  lesson(
    "Ĉe la merkato",
    "At the market",
    12,
    "singularo_pluralo",
    "Add -j to nouns and their adjectives for the plural. A red apple is ruĝa pomo. Two red apples are du ruĝaj pomoj. For plural direct objects, place -n after -j. After en, -n also shows movement. En la korbo means in the basket and en la korbon means into the basket.",
    [
      ["Hodiaŭ ni estas ĉe la merkato.", "Today we’re at the market."],
      [
        "Sur granda tablo estas ruĝaj pomoj kaj flavaj piroj.",
        "There are red apples and yellow pears on a large table.",
      ],
      ["— Kiom kostas la pomoj?", "“How much do the apples cost?”"],
      ["— Du eŭrojn por kilogramo.", "“Two euros per kilogram.”"],
      [
        "Mi aĉetas tri ruĝajn pomojn. Leo aĉetas du pirojn.",
        "I buy three red apples. Leo buys two pears.",
      ],
      [
        "Ni metas la fruktojn en la korbon.",
        "We put the fruit into the basket.",
      ],
    ],
    "How many pears does Leo buy?",
    ["Two", "Three", "One"],
  ),
  lesson(
    "En la parko",
    "In the park",
    13,
    "demandoj_kaj_respondoj",
    "Use ĉu to start a yes-or-no question. For a question about a place, start with kie (where). You only need one question word here.",
    [
      [
        "La suno brilas. Ni iras al la parko.",
        "The sun is shining. We go to the park.",
      ],
      [
        "— Kie estas Tom? Ĉu li estas apud la lago?",
        "“Where is Tom? Is he by the lake?”",
      ],
      [
        "— Ne, li sidas sur benko sub alta arbo.",
        "“No, he’s sitting on a bench under a tall tree.”",
      ],
      [
        "La birdoj kantas. Tom legas libron.",
        "The birds are singing. Tom is reading a book.",
      ],
      ["— Ĉu vi volas pomon, Tom?", "“Would you like an apple, Tom?”"],
      [
        "— Jes, dankon! Mi tre ŝatas pomojn.",
        "“Yes, thank you! I really like apples.”",
      ],
    ],
    "What is Tom doing?",
    ["Reading a book", "Climbing a tree", "Buying fruit"],
  ),
  lesson(
    "Bona mateno",
    "A good morning",
    14,
    "verboj",
    "Present-tense verbs end in -as for every subject. Mi legas can mean I read or I am reading. The time expression ĉiumatene tells you this is a habit.",
    [
      [
        "Ĉiumatene mi vekiĝas je la sepa horo.",
        "Every morning I wake up at seven o’clock.",
      ],
      [
        "Mi malfermas la fenestron kaj rigardas la lagon.",
        "I open the window and look at the lake.",
      ],
      [
        "En la kuirejo mia frato faras kafon.",
        "In the kitchen my brother makes coffee.",
      ],
      [
        "Ni manĝas panon kun butero kaj trinkas kafon.",
        "We eat bread with butter and drink coffee.",
      ],
      [
        "Post la matenmanĝo li iras al la lernejo.",
        "After breakfast he goes to school.",
      ],
      [
        "Mi restas hejme kaj laboras ĝis tagmezo.",
        "I stay home and work until noon.",
      ],
    ],
    "Who makes the coffee?",
    ["The narrator’s brother", "The narrator", "A friend"],
  ),
  lesson(
    "Vojaĝo per trajno",
    "A train journey",
    6,
    "tabelvortoj",
    "Kiam asks when. Kie asks where. Add -n to kie to ask about the destination of movement, giving kien (where to). Compare Kie vi estas? and Kien vi iras?",
    [
      ["— Kien vi iras hodiaŭ, Leo?", "“Where are you going today, Leo?”"],
      ["— Mi iras al la urbo per trajno.", "“I’m going to the city by train.”"],
      ["— Kiam la trajno foriras?", "“When does the train leave?”"],
      [
        "— Je la oka. Mi jam havas bileton.",
        "“At eight. I already have a ticket.”",
      ],
      [
        "Ĉe la stacidomo Leo vidas sian fraton.",
        "At the station Leo sees his brother.",
      ],
      [
        "Ili vojaĝas kune kaj rigardas la montojn tra la fenestro.",
        "They travel together and look at the mountains through the window.",
      ],
    ],
    "When does the train leave?",
    ["At eight", "At seven", "At noon"],
  ),
  lesson(
    "En la biblioteko",
    "At the library",
    15,
    "akuzativo",
    "An adjective describing a direct object also takes -n. In interesan libron both words describe the one thing you are looking for. The article la never changes.",
    [
      [
        "En la urbo estas granda biblioteko kun multaj libroj.",
        "There is a large library with many books in the city.",
      ],
      [
        "Ana serĉas interesan libron pri birdoj.",
        "Ana is looking for an interesting book about birds.",
      ],
      [
        "Ŝi demandas la bibliotekiston pri la libro.",
        "She asks the librarian about the book.",
      ],
      [
        "Li montras al ŝi malgrandan verdan libron.",
        "He shows her a small green book.",
      ],
      ["Ŝi demandas, ĉu ŝi povas legi ĝin hejme.", "She asks if she can read it at home."],
      [
        "— Jes, vi povas prunti ĝin por du semajnoj.",
        "“Yes, you can borrow it for two weeks.”",
      ],
    ],
    "What is the book about?",
    ["Birds", "Mountains", "The city"],
  ),
  lesson(
    "La ĝardeno",
    "The garden",
    16,
    "singularo_pluralo",
    "Use plural adjectives even after estas. La folioj estas verdaj means the leaves are green. Notice that the verb estas stays the same.",
    [
      [
        "Malantaŭ la blanka domo estas bela ĝardeno.",
        "Behind the white house is a beautiful garden.",
      ],
      [
        "La arboj estas altaj kaj la folioj estas verdaj.",
        "The trees are tall and the leaves are green.",
      ],
      [
        "Apud la arboj kreskas flavaj kaj blankaj floroj.",
        "Yellow and white flowers grow beside the trees.",
      ],
      [
        "Du infanoj sidas sur la mola herbo.",
        "Two children are sitting on the soft grass.",
      ],
      [
        "Ili plukas florojn por sia patrino.",
        "They are picking flowers for their mother.",
      ],
      [
        "Sur la tablo nun estas multaj belaj floroj.",
        "There are now many beautiful flowers on the table.",
      ],
    ],
    "Who will receive the flowers?",
    ["The children’s mother", "The librarian", "The children’s brother"],
  ),
  lesson(
    "Kion ni manĝu?",
    "What shall we eat?",
    17,
    "verboj",
    "The ending -u can express a suggestion, request or command. Ni kuiru means let’s cook. With a question word, Kion ni manĝu? asks for a suggestion.",
    [
      ["— Mi malsatas. Kion ni manĝu?", "“I’m hungry. What shall we eat?”"],
      [
        "— Ni kuiru supon! Ĉu ni havas legomojn?",
        "“Let’s make soup! Do we have vegetables?”",
      ],
      [
        "— Jes, en la korbo estas karotoj kaj terpomoj.",
        "“Yes, there are carrots and potatoes in the basket.”",
      ],
      [
        "— Bonvolu lavi la legomojn. Mi tranĉos la panon.",
        "“Please wash the vegetables. I’ll cut the bread.”",
      ],
      ["La supo estas varma kaj bongusta.", "The soup is hot and delicious."],
      [
        "— Venu al la tablo kaj manĝu kun ni!",
        "“Come to the table and eat with us!”",
      ],
    ],
    "What will they cook?",
    ["Soup", "Bread", "A cake"],
  ),
  lesson(
    "Dimanĉa promenado",
    "A Sunday walk",
    18,
    "pronomoj",
    "Si refers back to a third-person subject. Lia hundo is another male’s dog when Tom is the subject. Sia hundo is Tom’s own dog. Add -n in the object sian hundon.",
    [
      [
        "Dimanĉe Tom promenas kun sia hundo en la parko.",
        "On Sundays Tom walks with his dog in the park.",
      ],
      [
        "La hundo kuras inter la arboj kaj ludas en la herbo.",
        "The dog runs among the trees and plays in the grass.",
      ],
      [
        "Tom sidas sur benko kaj legas sian libron.",
        "Tom sits on a bench and reads his book.",
      ],
      ["Subite li ne vidas sian hundon.", "Suddenly he can’t see his dog."],
      ["— Kie vi estas? Venu ĉi tien!", "“Where are you? Come here!”"],
      [
        "La hundo revenas kun granda branĉo. Tom ridas.",
        "The dog returns with a big branch. Tom laughs.",
      ],
    ],
    "What does the dog bring back?",
    ["A branch", "A book", "An apple"],
  ),
  lesson(
    "Hieraŭ ĉe la lago",
    "Yesterday at the lake",
    19,
    "verboj",
    "Use -is for a past event or state. Brilas becomes brilis, and estas becomes estis. There is no separate past-tense form for each person.",
    [
      [
        "Hieraŭ estis bela tago. La suno brilis.",
        "Yesterday was a beautiful day. The sun was shining.",
      ],
      [
        "Matene ni iris al la lago kun niaj amikoj.",
        "In the morning we went to the lake with our friends.",
      ],
      [
        "La akvo estis malvarma, sed Leo kaj mi naĝis.",
        "The water was cold, but Leo and I swam.",
      ],
      [
        "Tom restis sur la bordo kaj legis.",
        "Tom stayed on the shore and read.",
      ],
      [
        "Poste ni manĝis panon kaj fruktojn sub la arboj.",
        "Later we ate bread and fruit under the trees.",
      ],
      [
        "Kiam ni revenis hejmen, ni estis lacaj sed feliĉaj.",
        "When we returned home, we were tired but happy.",
      ],
    ],
    "Who stayed on the shore?",
    ["Tom", "The narrator and Leo", "Leo"],
  ),
  lesson(
    "Morgaŭ en la montoj",
    "Tomorrow in the mountains",
    20,
    "verboj",
    "Swap -as for -os to talk about the future. Ni iros means we will go. After a verb like volas or povos, use the infinitive ending -i for the second action.",
    [
      [
        "Morgaŭ ni vojaĝos al la montoj per trajno.",
        "Tomorrow we’ll travel to the mountains by train.",
      ],
      [
        "Ni foriros frue, ĉar la vojaĝo estos longa.",
        "We’ll leave early because the journey will be long.",
      ],
      [
        "Mi prenos akvon, panon kaj du pomojn.",
        "I’ll take water, bread and two apples.",
      ],
      ["Leo kunportos sian novan fotilon.", "Leo will bring his new camera."],
      [
        "Se la suno brilos, ni povos vidi la lagon de sur la monto.",
        "If the sun shines, we’ll be able to see the lake from the mountain.",
      ],
      [
        "Vespere ni revenos al la urbo.",
        "In the evening we’ll return to town.",
      ],
    ],
    "Why will they leave early?",
    ["The trip will be long", "The train is late", "They want to swim"],
  ),
  lesson(
    "Letero al Ana",
    "A letter to Ana",
    21,
    "tabelvortoj",
    "Ki- words often ask a question. Ti- words point to the answer. Kie pairs with tie (there), and kiam with tiam (then). Add ĉi for nearness, as in ĉi tie (here).",
    [
      ["Kara Ana, kiel vi fartas?", "Dear Ana, how are you?"],
      [
        "Mi nun loĝas en alia urbo. Ĉi tie estas multaj parkoj.",
        "I now live in another city. There are many parks here.",
      ],
      [
        "Apud mia hejmo estas kafejo. Tie mi ofte skribas leterojn.",
        "There’s a café near my home. I often write letters there.",
      ],
      ["Kiam vi venos al mia urbo?", "When will you come to my city?"],
      [
        "En majo la ĝardenoj estos belaj. Tiam ni povos promeni kune.",
        "In May the gardens will be beautiful. Then we’ll be able to walk together.",
      ],
      ["Ĝis baldaŭ! Via amiko, Leo.", "See you soon! Your friend, Leo."],
    ],
    "Where does Leo often write letters?",
    ["At a café", "In a park", "At the station"],
  ),
  lesson(
    "Se mi havus tempon",
    "If I had time",
    22,
    "verboj",
    "Use -us to imagine a situation. In Se mi havus tempon, mi legus, both verbs take -us. The ending expresses a condition, without fixing the time.",
    [
      [
        "— Kion vi farus, se vi havus pli da tempo?",
        "“What would you do if you had more time?”",
      ],
      [
        "— Mi legus ĉiujn librojn en mia ĉambro.",
        "“I would read all the books in my room.”",
      ],
      ["— Kaj se vi havus grandan ĝardenon?", "“And if you had a big garden?”"],
      [
        "— Mi plantus arbojn kaj florojn. Kaj vi?",
        "“I would plant trees and flowers. And you?”",
      ],
      [
        "— Mi sidus sub la arboj kun bona libro kaj taso da teo.",
        "“I’d sit under the trees with a good book and a cup of tea.”",
      ],
      ["— Do ni ambaŭ legus!", "“So we’d both read!”"],
    ],
    "Which activity would both speakers enjoy?",
    ["Reading", "Planting trees", "Making coffee"],
  ),
  lesson(
    "La perdita korbo",
    "The lost basket",
    23,
    "tabelvortoj",
    "Kiu can join a description to a person or thing. In la virino, kiu serĉas, kiu is the subject. In la korbo, kiun ŝi serĉas, kiun is the object, so it takes -n.",
    [
      [
        "Sur benko apud la merkato Ana trovis korbon.",
        "On a bench near the market Ana found a basket.",
      ],
      [
        "En la korbo estis libro, kiun ŝi jam legis.",
        "In the basket was a book that she had already read.",
      ],
      [
        "Ŝi vidis virinon, kiu serĉis ion sub la benko.",
        "She saw a woman who was looking for something under the bench.",
      ],
      ["Ana demandis, ĉu ĉi tiu korbo apartenas al la virino.", "Ana asked if the basket belonged to the woman."],
      [
        "La virino diris, ke ĝi estas la korbo, kiun ŝi perdis tiun tagon.",
        "The woman said it was the basket she had lost that day.",
      ],
      [
        "La virino dankis ŝin kaj donis al ŝi ruĝan pomon.",
        "The woman thanked her and gave her a red apple.",
      ],
    ],
    "What does the woman give Ana?",
    ["A red apple", "A basket", "A book"],
  ),
  lesson(
    "Ĝis la revido!",
    "See you again!",
    24,
    "verboj",
    "Follow the time changes in this story. Lernis looks back, lernas describes the present, and lernos looks ahead. Try retelling the story from Ana’s point of view using mi.",
    [
      [
        "Antaŭ unu jaro Ana lernis siajn unuajn vortojn en Esperanto.",
        "One year ago Ana learned her first words in Esperanto.",
      ],
      [
        "Tiam ŝi povis diri nur kelkajn frazojn.",
        "Then she could say only a few sentences.",
      ],
      [
        "Nun ŝi legas librojn kaj parolas kun amikoj el multaj landoj.",
        "Now she reads books and speaks with friends from many countries.",
      ],
      [
        "Hodiaŭ ŝi renkontas novan amikon ĉe la lago.",
        "Today she meets a new friend by the lake.",
      ],
      [
        "Ana demandas, ĉu li ankaŭ lernas Esperanton.",
        "Ana asks if he is learning Esperanto too.",
      ],
      [
        "— Jes, kaj morgaŭ mi lernos pli. Ĉu ni legu kune?",
        "“Yes, and tomorrow I’ll learn more. Shall we read together?”",
      ],
      ["Ana volonte akceptas. Ĝis la revido!", "Ana gladly agrees. See you again!"],
    ],
    "What will the new friends do together?",
    ["Read", "Travel abroad", "Make soup"],
  ),
];
// Letter, approximate sound and a recorded example.
export const letters = [
  ["c", "ts in cats", "citrono"],
  ["ĉ", "ch in chair", "ĉambro"],
  ["ĝ", "j in jam", "ĝardeno"],
  ["ĥ", "ch in Scottish loch", "eĥo"],
  ["ĵ", "s in pleasure", "ĵurnalo"],
  ["ŝ", "sh in shoe", "ŝatas"],
  ["ŭ", "w in now", "ankaŭ"],
];
export const wordsIn = (text) => text.toLowerCase().match(/\p{L}+/gu) ?? [];
export const words = [
  ...new Set(
    lessons.flatMap((l) => l.sentences.flatMap(([eo]) => wordsIn(eo))),
  ),
];
