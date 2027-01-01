// src/data/artwork-prompts.ts
// Ready-made generator prompts, one per sculpture, offered by the site assistant
// ("Recreate it with AI"). They only describe what is visible in the piece; the
// options fill the panel of /create. Each text must fit in
// MAX_PREFILL_PROMPT_LENGTH (500). A sculpture missing here gets an automatic
// prompt built from its own record (src/lib/assistant/recreate.ts).
import type { GeneratorConfig } from "@/data/quiz/generator";
import type { ArtworkLocale } from "@/lib/artwork-i18n";

export type ArtworkPrompt = {
  prompt: Record<ArtworkLocale, string>;
  config: GeneratorConfig;
};

export const ARTWORK_PROMPTS: Record<string, ArtworkPrompt> = {
  "chat-dore": {
    prompt: {
      fr: "Sculpture murale en papier mâché d’un chat stylisé, construit en formes géométriques inspirées de l’origami. Structure ajourée qui laisse passer la lumière, surface dorée, petites touches arc-en-ciel et nœud en tissu arc-en-ciel sur la tête. Le chat semble flotter dans son cadre.",
      en: "Papier-mâché wall sculpture of a stylized cat built from origami-inspired geometric shapes. Openwork structure that lets the light through, golden surface, small rainbow touches and a rainbow fabric bow on its head. The cat seems to float inside its frame.",
      es: "Escultura mural de papel maché de un gato estilizado, construido con formas geométricas inspiradas en el origami. Estructura calada que deja pasar la luz, superficie dorada, pequeños toques arcoíris y un lazo de tela arcoíris en la cabeza. El gato parece flotar en su marco.",
    },
    config: { type: "mural", direction: "origami", colors: ["dore", "multicolore"], size: "50x70", frame: true, frameColor: "noir", frameMaterial: "metal" },
  },
  emergences: {
    prompt: {
      fr: "Sculpture murale en papier mâché au relief organique, inspirée des cellules et des alvéoles naturelles. Les cavités et les courbes s’enchaînent dans un mouvement fluide, comme une matière vivante qui grandit, et la lumière rasante en révèle la profondeur.",
      en: "Papier-mâché wall sculpture with an organic relief inspired by cells and natural honeycombs. Hollows and curves follow one another in a fluid movement, like living matter growing, and raking light reveals their depth.",
      es: "Escultura mural de papel maché con un relieve orgánico inspirado en las células y los alveolos naturales. Las cavidades y las curvas se encadenan en un movimiento fluido, como una materia viva que crece, y la luz rasante revela su profundidad.",
    },
    config: { type: "mural", direction: "organique", colors: [], size: "50x70", frame: false, texture: "relief" },
  },
  "eveil-lumineux": {
    prompt: {
      fr: "Lampe sculpturale en papier mâché aux lignes fluides, presque aquatiques, autour d’un cercle central rétroéclairé qui évoque un œil ouvert sur le monde. Touches dorées texturées qui captent la lumière, présence douce et contemporaine.",
      en: "Papier-mâché sculptural lamp with fluid, almost aquatic lines flowing around a backlit central circle that suggests an eye open to the world. Textured golden accents catch the light, with a soft contemporary presence.",
      es: "Lámpara escultural de papel maché con líneas fluidas, casi acuáticas, alrededor de un círculo central retroiluminado que evoca un ojo abierto al mundo. Toques dorados con textura que captan la luz, presencia suave y contemporánea.",
    },
    config: { type: "luminosa", direction: "organique", colors: ["dore"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "interieure", texture: "relief" },
  },
  "fleur-de-lys": {
    prompt: {
      fr: "Petit tableau mural avec une fleur de lys sculptée en papier mâché, posée sur la vitre transparente d’un cadre en bois. De minuscules lumières LED intégrées l’entourent d’une lueur douce. Composition centrée, élégante et raffinée.",
      en: "Small wall piece with a fleur-de-lis sculpted in papier-mâché, set on the clear glass of a wooden frame. Tiny integrated LED lights surround it with a soft glow. Centred, elegant and refined composition.",
      es: "Pequeño cuadro mural con una flor de lis esculpida en papel maché, colocada sobre el vidrio transparente de un marco de madera. Diminutas luces LED integradas la rodean de un brillo suave. Composición centrada, elegante y refinada.",
    },
    config: { type: "mural", direction: "lumineux", colors: [], size: "30x40", frame: true, frameMaterial: "bois" },
  },
  "fragmentation-chromatique": {
    prompt: {
      fr: "Sculpture murale abstraite faite de fragments de papier mâché façonnés et peints à la main. Éclats de couleurs vives, assemblage précis et espaces vides entre les morceaux, comme une forme qui se défait et se recompose.",
      en: "Abstract wall sculpture made of papier-mâché fragments shaped and painted by hand. Bursts of vivid colour, precise assembly and empty spaces between the pieces, like a form coming apart and being rebuilt.",
      es: "Escultura mural abstracta hecha de fragmentos de papel maché modelados y pintados a mano. Destellos de colores vivos, ensamblaje preciso y espacios vacíos entre las piezas, como una forma que se deshace y se recompone.",
    },
    config: { type: "mural", direction: "abstrait", colors: ["multicolore"], size: "30x40", frame: true, frameColor: "noir", frameMaterial: "bois" },
  },
  "fusion-des-consciences": {
    prompt: {
      fr: "Sculpture murale en papier mâché représentant la rencontre de deux consciences : deux formes en relief venues de mondes différents se rejoignent et fusionnent en une seule. Composition symbolique, calme et puissante.",
      en: "Papier-mâché wall sculpture showing the meeting of two consciousnesses: two relief forms from different worlds come together and merge into one. Symbolic composition, calm and powerful.",
      es: "Escultura mural de papel maché que representa el encuentro de dos conciencias: dos formas en relieve llegadas de mundos distintos se unen y se funden en una sola. Composición simbólica, serena y poderosa.",
    },
    config: { type: "mural", direction: "abstrait", colors: [], size: "30x40", frame: true, frameColor: "noir", frameMaterial: "metal" },
  },
  "harmonie-naturelle": {
    prompt: {
      fr: "Sculpture murale en papier mâché où des fleurs, des racines et des formes végétales en pleine croissance débordent d’un cadre aux lignes strictes. Volumes modelés à la main, nuances de blanc, d’or et de vert, matière délicate et vivante.",
      en: "Papier-mâché wall sculpture where flowers, roots and growing plant forms spill out of a strict, straight-lined frame. Hand-modelled volumes in shades of white, gold and green, delicate and living material.",
      es: "Escultura mural de papel maché en la que flores, raíces y formas vegetales en pleno crecimiento desbordan un marco de líneas rectas. Volúmenes modelados a mano, matices de blanco, dorado y verde, materia delicada y viva.",
    },
    config: { type: "mural", direction: "botanique", colors: ["blanc", "dore", "vert"], size: "50x70", frame: true, frameColor: "noir", frameMaterial: "metal" },
  },
  iron: {
    prompt: {
      fr: "Sculpture lumineuse en papier mâché d’un oiseau aquatique au long cou incliné, plumes modelées une à une. Des branches et des feuilles montent du socle jusqu’au bec. Finition dorée, lumière LED douce qui traverse les plumes.",
      en: "Luminous papier-mâché sculpture of a water bird with a long bowed neck and feathers modelled one by one. Branches and leaves rise from the base up to its beak. Golden finish, soft LED light shining through the feathers.",
      es: "Escultura luminosa de papel maché de un ave acuática de largo cuello inclinado, con plumas modeladas una a una. Ramas y hojas suben desde la base hasta el pico. Acabado dorado, luz LED suave que atraviesa las plumas.",
    },
    config: { type: "luminosa", direction: "figuratif", colors: ["dore"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "ajouree", texture: "relief" },
  },
  "lampe-totem": {
    prompt: {
      fr: "Lampe totem en papier mâché montée sur trois pieds élancés. Corps blanc ajouré, décoré de motifs géométriques noirs peints à la main. La lumière chaude passe par les ouvertures, dans un style ethnique contemporain.",
      en: "Papier-mâché totem lamp standing on three slender legs. White openwork body decorated with hand-painted black geometric patterns. Warm light passes through the openings, in a contemporary ethnic style.",
      es: "Lámpara tótem de papel maché sobre tres patas estilizadas. Cuerpo blanco calado, decorado con motivos geométricos negros pintados a mano. La luz cálida pasa por las aberturas, con un estilo étnico contemporáneo.",
    },
    config: { type: "luminosa", direction: "geometrique", colors: ["noir", "blanc"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "ajouree" },
  },
  "lanterne-plafonnier": {
    prompt: {
      fr: "Lanterne de plafond en papier mâché, inspirée des luminaires coloniaux de Cuba. Motifs ornementaux sculptés en détail à la main, finition dorée, suspendue à une chaîne. Lumière chaleureuse à travers ses panneaux latéraux.",
      en: "Papier-mâché ceiling lantern inspired by the colonial lights of Cuba. Ornamental motifs sculpted by hand in fine detail, golden finish, hanging from a chain. Warm light shining through its side panels.",
      es: "Farol de techo de papel maché inspirado en las luminarias coloniales de Cuba. Motivos ornamentales esculpidos a mano con detalle, acabado dorado, suspendido de una cadena. Luz cálida a través de sus paneles laterales.",
    },
    config: { type: "luminosa", direction: "lumineux", colors: ["dore"], size: "50x70", frame: false, lightType: "suspension", lightDiffusion: "ajouree", texture: "relief" },
  },
  "ondulation-lumineuse": {
    prompt: {
      fr: "Lampe-sculpture abstraite en papier mâché aux courbes fluides. Surface blanche et mate, ouvertures sculptées d’où sort une lumière douce, blanche et jaune. Silhouette organique, élégante et épurée.",
      en: "Abstract papier-mâché lamp sculpture with fluid curves. Matte white surface and sculpted openings that give off a soft white and yellow light. Organic, elegant and uncluttered silhouette.",
      es: "Lámpara-escultura abstracta de papel maché con curvas fluidas. Superficie blanca y mate, aberturas esculpidas de las que sale una luz suave, blanca y amarilla. Silueta orgánica, elegante y depurada.",
    },
    config: { type: "luminosa", direction: "organique", colors: ["blanc"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "interieure", texture: "lisse" },
  },
  "perroquet-lumineux": {
    prompt: {
      fr: "Sculpture murale en papier mâché d’un perroquet perché sur une branche. Plumage vert émeraude, or et cuivré, branche blanche qui ondule comme une liane. Une lumière intégrée éclaire discrètement l’ensemble, entre nature et rêve.",
      en: "Papier-mâché wall sculpture of a parrot perched on a branch. Emerald green, gold and copper plumage, white branch winding like a vine. An integrated light softly illuminates the whole piece, between nature and dream.",
      es: "Escultura mural de papel maché de un loro posado sobre una rama. Plumaje verde esmeralda, dorado y cobrizo, rama blanca que ondula como una liana. Una luz integrada ilumina discretamente el conjunto, entre la naturaleza y el sueño.",
    },
    config: { type: "mural", direction: "figuratif", colors: ["vert", "dore", "blanc"], size: "50x70", frame: false, texture: "relief" },
  },
  rugissement: {
    prompt: {
      fr: "Tête de lion murale en papier mâché, gueule ouverte et crocs visibles, qui surgit de son cadre. Facettes inspirées de l’origami, visage blanc, coulures de peinture orange et saumon dans la crinière, rouge, jaune et doré sur le museau.",
      en: "Papier-mâché wall sculpture of a lion’s head, jaws open and fangs showing, bursting out of its frame. Origami-inspired facets, white face, drips of orange and salmon paint in the mane, red, yellow and gold on the muzzle.",
      es: "Cabeza de león mural de papel maché, con las fauces abiertas y los colmillos a la vista, que surge de su marco. Facetas inspiradas en el origami, rostro blanco, pintura naranja y salmón que chorrea por la melena, rojo, amarillo y dorado en el hocico.",
    },
    config: { type: "mural", direction: "origami", colors: ["blanc", "orange", "rouge", "jaune"], size: "50x70", frame: true, frameColor: "noir", frameMaterial: "metal" },
  },
  "support-a-vins": {
    prompt: {
      fr: "Meuble à vin sculptural en papier mâché. Des formes ondulantes, presque liquides, entourent les bouteilles comme une vague. Alvéoles dorées à l’intérieur, comme une ruche ou un corail, éclairage chaud intégré et plateau supérieur doré.",
      en: "Sculptural papier-mâché wine cabinet. Undulating, almost liquid shapes wrap around the bottles like a wave. Golden cells inside, like a beehive or coral, warm integrated lighting and a golden top.",
      es: "Mueble para vinos escultural de papel maché. Formas ondulantes, casi líquidas, rodean las botellas como una ola. Alveolos dorados en el interior, como una colmena o un coral, iluminación cálida integrada y superficie superior dorada.",
    },
    config: { type: "objeto", direction: "organique", colors: ["dore"], size: "70x100", frame: false, texture: "relief" },
  },
  "symphonie-florale": {
    prompt: {
      fr: "Sculpture murale en papier mâché d’un violon suspendu, entouré de branches fleuries. Ses cordes sont des lignes de lumière LED verte qui traversent le corps blanc de l’instrument. Ambiance poétique et végétale.",
      en: "Papier-mâché wall sculpture of a suspended violin surrounded by flowering branches. Its strings are lines of green LED light running across the white body of the instrument. Poetic, botanical mood.",
      es: "Escultura mural de papel maché de un violín suspendido, rodeado de ramas floridas. Sus cuerdas son líneas de luz LED verde que recorren el cuerpo blanco del instrumento. Ambiente poético y vegetal.",
    },
    config: { type: "mural", direction: "botanique", colors: ["blanc", "vert"], size: "50x70", frame: true, frameMaterial: "bois" },
  },
  "tete-de-cerf": {
    prompt: {
      fr: "Tête de cerf murale en papier mâché, aux facettes géométriques inspirées de l’origami. Surface blanche et mate, fines lignes dorées qui soulignent les arêtes, quelques facettes bleu pâle et bois dorés. Composition centrée, élégante et épurée.",
      en: "Papier-mâché wall sculpture of a deer head with origami-inspired geometric facets. Matte white surface, thin golden lines along the edges, a few pale blue facets and golden antlers. Centred, elegant and uncluttered composition.",
      es: "Cabeza de ciervo mural de papel maché, con facetas geométricas inspiradas en el origami. Superficie blanca y mate, finas líneas doradas que marcan las aristas, algunas facetas azul pálido y astas doradas. Composición centrada, elegante y depurada.",
    },
    config: { type: "mural", direction: "origami", colors: ["blanc", "dore", "bleu"], size: "50x70", frame: true, frameColor: "noir", frameMaterial: "metal" },
  },
  "tete-de-cerf-fragmentee": {
    prompt: {
      fr: "Tête de cerf murale en papier mâché, faite de pièces anguleuses assemblées comme un origami. Structure ajourée qui laisse voir l’intérieur, peinture noire nuancée à l’effet métallique brut, bois dorés très contrastés. Elle semble flotter dans son cadre.",
      en: "Papier-mâché wall sculpture of a deer head made of angular pieces assembled like origami. Openwork structure revealing the inside, shaded black paint with a raw metallic effect, strongly contrasting golden antlers. It seems to float in its frame.",
      es: "Cabeza de ciervo mural de papel maché, hecha de piezas angulares ensambladas como un origami. Estructura calada que deja ver el interior, pintura negra matizada con efecto metálico bruto, astas doradas muy contrastadas. Parece flotar en su marco.",
    },
    config: { type: "mural", direction: "origami", colors: ["noir", "dore"], size: "50x70", frame: true, frameColor: "noir", frameMaterial: "metal" },
  },
  trajectoire: {
    prompt: {
      fr: "Sculpture murale en papier mâché au relief organique, traversée par une trajectoire de capsules de café recyclées et dorées. Les éléments dorés avancent sur la surface texturée comme un chemin en mouvement.",
      en: "Papier-mâché wall sculpture with an organic relief, crossed by a trajectory of recycled golden coffee capsules. The golden elements travel over the textured surface like a path in motion.",
      es: "Escultura mural de papel maché con relieve orgánico, atravesada por una trayectoria de cápsulas de café recicladas y doradas. Los elementos dorados avanzan sobre la superficie texturizada como un camino en movimiento.",
    },
    config: { type: "mural", direction: "abstrait", colors: ["dore"], size: "50x70", frame: false, texture: "relief" },
  },
};
