// src/data/artwork-prompts.ts
// Ready-made generator prompts, one per sculpture, offered by the site assistant
// ("Recreate it with AI"). They describe the piece as its cover photo shows it
// (shapes, colours, frame): look at the photo before writing one. The options
// fill the panel of /create. Each text must fit in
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
      fr: "Sculpture murale en papier mâché d’un chat stylisé, tout en hauteur, à la longue queue courbée. Silhouette dorée et ajourée : polygones irréguliers remplis de fines barres parallèles, quelques-unes peintes aux couleurs de l’arc-en-ciel. Un nœud en tissu arc-en-ciel à la nuque. Fixé sur la vitre transparente d’un fin cadre noir, la queue dépasse en bas ; derrière le verre, le mur clair et son ombre.",
      en: "Papier-mâché wall sculpture of a tall stylized cat with a long curved tail. Golden openwork silhouette: irregular polygons filled with thin parallel bars, a few of them painted in rainbow colours. A rainbow fabric bow at the back of its neck. Mounted on the clear glass pane of a thin black frame, the tail hanging below it; behind the glass, the light wall and its shadow.",
      es: "Escultura mural de papel maché de un gato estilizado y alargado, con una larga cola curvada. Silueta dorada y calada: polígonos irregulares rellenos de finas barras paralelas, algunas pintadas con los colores del arcoíris. Un lazo de tela arcoíris en la nuca. Fijado sobre el vidrio transparente de un marco negro fino, la cola sobresale por debajo; tras el vidrio, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "geometrique", colors: ["dore", "multicolore"], size: "50x70", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "metal" },
  },
  emergences: {
    prompt: {
      fr: "Relief mural en papier mâché entièrement blanc et mat, sur un panneau rectangulaire. Au centre, un groupe de grandes alvéoles hexagonales irrégulières et profondes, comme une ruche, laisse voir d’autres formes dessous. Tout autour, la matière ondule en plis doux, comme des racines ou du tissu. Lumière rasante, ombres délicates. Cadre en chêne clair, avec un espace vide entre le panneau et le cadre.",
      en: "All-white matte papier-mâché wall relief on a rectangular panel. At the centre, a cluster of large, deep, irregular hexagonal cells, like a beehive, reveals more shapes underneath. All around, the material ripples in soft folds, like roots or fabric. Raking light, delicate shadows. Light oak frame, with an empty gap between the panel and the frame.",
      es: "Relieve mural de papel maché completamente blanco y mate, sobre un panel rectangular. En el centro, un grupo de grandes alveolos hexagonales irregulares y profundos, como una colmena, deja ver otras formas debajo. Alrededor, la materia ondula en pliegues suaves, como raíces o tela. Luz rasante, sombras delicadas. Marco de roble claro, con un espacio vacío entre el panel y el marco.",
    },
    config: { type: "mural", direction: "organique", colors: ["blanc"], size: "50x70", frame: true, frameColor: "dore", frameMaterial: "bois", texture: "relief" },
  },
  "eveil-lumineux": {
    prompt: {
      fr: "Lampe sculpturale en papier mâché blanc mat, à la silhouette ovale penchée, posée sur un socle rectangulaire blanc. Dans le haut, un grand anneau de lumière blanche, vide au centre. À gauche, des nervures ramifiées et ajourées, comme une feuille ou une aile. À droite, un large ruban strié brun doré s’enroule autour de l’anneau et descend jusqu’au socle.",
      en: "Sculptural lamp in matte white papier-mâché, a leaning oval silhouette on a white rectangular base. Near the top, a large ring of white light, empty in the middle. On the left, branching openwork ribs, like a leaf or a wing. On the right, a wide ridged golden-brown ribbon curls around the ring and runs down to the base.",
      es: "Lámpara escultural de papel maché blanco mate, de silueta ovalada e inclinada, sobre una base rectangular blanca. Arriba, un gran anillo de luz blanca, vacío en el centro. A la izquierda, nervaduras ramificadas y caladas, como una hoja o un ala. A la derecha, una ancha cinta estriada de color marrón dorado rodea el anillo y baja hasta la base.",
    },
    config: { type: "luminosa", direction: "organique", colors: ["blanc", "dore"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "interieure", texture: "relief" },
  },
  "fleur-de-lys": {
    prompt: {
      fr: "Sculpture murale en papier mâché : une grande fleur de lys naturelle, grande ouverte, vue de face, posée sur la vitre transparente d’un large cadre noir en bois. Derrière le verre : le mur clair, l’ombre décalée de la fleur, un léger reflet. L’or vieilli brillant domine ; rose pâle et blanc dans les creux. Pétales épais, froissés, aux bords très ondulés. Du centre sortent de fines étamines blanches, une mini LED allumée au bout de chacune. Tige courbe, une feuille nervurée, une autre en ruban.",
      en: "Papier-mâché wall sculpture: one large natural lily, wide open, seen from the front, mounted on the clear glass pane of a wide black wooden frame. Behind the glass: the light wall, the flower’s offset shadow, a faint reflection. Shiny aged gold dominates; pale pink and white in the hollows. Thick, crumpled petals with very wavy edges. Thin white stamens rise from the centre, each with a tiny lit LED at its tip. Curved stem, one deeply veined leaf, another like a wavy ribbon.",
      es: "Escultura mural de papel maché: un gran lirio natural, muy abierto, visto de frente, montado sobre el vidrio transparente de un ancho marco negro de madera. Tras el vidrio: la pared clara, la sombra separada de la flor, un leve reflejo. Domina el dorado envejecido brillante; rosa pálido y blanco en los huecos. Pétalos gruesos, arrugados, bordes muy ondulados. Del centro salen finos estambres blancos, cada uno con una mini LED encendida en la punta. Tallo curvo, una hoja nervada, otra en cinta.",
    },
    config: { type: "mural", direction: "botanique", colors: ["dore"], size: "30x40", frame: true, frameColor: "noir", frameMaterial: "bois", frameGlass: true, texture: "relief" },
  },
  "fragmentation-chromatique": {
    prompt: {
      fr: "Sculpture murale en papier mâché : un buste humain de profil, composé d’une vingtaine de fragments blancs et irréguliers, séparés par des espaces vides, comme une mosaïque brisée. Les fragments sont éclaboussés de peinture bleue, jaune, orange et verte, avec des coulures et des lignes fines. Fragments fixés sur la vitre transparente d’un cadre noir ; derrière le verre et dans les espaces vides, le mur clair et leur ombre.",
      en: "Papier-mâché wall sculpture: a human bust in profile made of about twenty irregular white fragments separated by empty gaps, like a broken mosaic. The fragments are splashed with blue, yellow, orange and green paint, with drips and fine lines. The fragments are mounted on the clear glass pane of a black frame; behind the glass and in the gaps, the light wall and their shadow.",
      es: "Escultura mural de papel maché: un busto humano de perfil, compuesto por una veintena de fragmentos blancos e irregulares, separados por espacios vacíos, como un mosaico roto. Los fragmentos están salpicados de pintura azul, amarilla, naranja y verde, con chorreos y líneas finas. Fragmentos fijados sobre el vidrio transparente de un marco negro; tras el vidrio y en los huecos, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "figuratif", colors: ["blanc", "bleu", "jaune", "orange"], size: "30x40", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "bois" },
  },
  "fusion-des-consciences": {
    prompt: {
      fr: "Sculpture murale ajourée en papier mâché, en S compact : deux blocs larges, violet en haut, bleu turquoise en bas, reliés au centre par une petite spirale. Chaque bloc a quatre colonnes de grands trous ronds alignés, séparées par d’épaisses nervures lisses. Contours doux et arrondis, sans pointes ; plis froissés seulement en haut et en bas. Le violet se fond dans le turquoise, peinture laquée. Fixée sur la vitre transparente d’un cadre noir ; à travers les trous, le mur clair et son ombre.",
      en: "Openwork papier-mâché wall sculpture, a compact S: two wide blocks, violet at the top, turquoise blue at the bottom, joined at the centre by a small spiral. Each block has four columns of large, neatly aligned round holes, separated by thick smooth ribs. Soft rounded outline, no spikes; crumpled folds only at the very top and very bottom. The violet melts into the turquoise, lacquered paint. Mounted on the clear glass pane of a black frame; light wall and shadow visible through the holes.",
      es: "Escultura mural calada de papel maché, en S compacta: dos bloques anchos, violeta arriba, azul turquesa abajo, unidos en el centro por una pequeña espiral. Cada bloque tiene cuatro columnas de grandes agujeros redondos alineados, entre nervaduras gruesas y lisas. Contorno suave y redondeado, sin puntas; pliegues arrugados solo arriba y abajo. El violeta se funde con el turquesa, pintura lacada. Fijada sobre el vidrio transparente de un marco negro; por los agujeros, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "organique", colors: ["bleu", "turquoise", "degrade"], size: "30x40", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "metal", texture: "relief" },
  },
  "harmonie-naturelle": {
    prompt: {
      fr: "Sculpture murale en papier mâché : de longues tiges brunes et dorées montent en courbes, avec des fleurs blanches proches de l’arum, au cœur jaune, et de grandes feuilles vertes aux bords ondulés rehaussés d’or. Les plantes s’enroulent et débordent d’un fin cadre noir ouvert, sans fond. Volumes généreux, peinture satinée, esprit Art nouveau.",
      en: "Papier-mâché wall sculpture: long brown and golden stems rise in curves, with white calla-like flowers with yellow hearts, and large green leaves with ruffled edges highlighted in gold. The plants twist and spill out of a thin open black frame with no backing. Generous volumes, satin paint, Art Nouveau spirit.",
      es: "Escultura mural de papel maché: largos tallos marrones y dorados suben en curvas, con flores blancas parecidas a calas, de corazón amarillo, y grandes hojas verdes de bordes ondulados realzados en dorado. Las plantas se enroscan y desbordan un fino marco negro abierto, sin fondo. Volúmenes generosos, pintura satinada, espíritu Art nouveau.",
    },
    config: { type: "mural", direction: "botanique", colors: ["vert", "dore", "blanc"], size: "50x70", frame: true, frameColor: "noir", frameMaterial: "metal", texture: "relief" },
  },
  iron: {
    prompt: {
      fr: "Sculpture lumineuse en papier mâché d’un oiseau aquatique debout sur un socle rond, entièrement doré. Long cou incliné vers l’avant et long bec pointé vers le bas, qui rejoint des branches torsadées dorées aux petites feuilles blanches. Plumes modelées une à une sur l’aile ; une lumière chaude s’échappe entre elles.",
      en: "Luminous papier-mâché sculpture of a water bird standing on a round base, golden all over. Long neck bowed forward and a long beak pointing down to meet twisted golden branches with small white leaves. Feathers modelled one by one on the wing, with warm light escaping between them.",
      es: "Escultura luminosa de papel maché de un ave acuática de pie sobre una base redonda, toda dorada. Largo cuello inclinado hacia delante y largo pico apuntando hacia abajo, que se une a unas ramas retorcidas doradas con pequeñas hojas blancas. Plumas modeladas una a una en el ala; una luz cálida sale entre ellas.",
    },
    config: { type: "luminosa", direction: "figuratif", colors: ["dore", "blanc"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "ajouree", texture: "relief" },
  },
  "lampe-totem": {
    prompt: {
      fr: "Petite lampe de table en papier mâché sur trois pieds blancs, coniques et écartés. Corps arrondi blanc à la texture brute, percé d’ouvertures irrégulières aux bords arrondis, à l’intérieur orangé. Large bande noire en haut, fine bande noire au milieu et lignes noires croisées, peintes à la main. Lumière chaude à travers les ouvertures.",
      en: "Small papier-mâché table lamp on three white, tapered, splayed legs. Rounded white body with a raw texture, pierced with irregular openings with rounded edges and an orange interior. Wide black band at the top, thin black band around the middle and hand-painted crossing black lines. Warm light through the openings.",
      es: "Pequeña lámpara de mesa de papel maché sobre tres patas blancas, cónicas y abiertas. Cuerpo redondeado blanco de textura rugosa, perforado con aberturas irregulares de bordes redondeados e interior anaranjado. Ancha banda negra arriba, fina banda negra en el centro y líneas negras cruzadas, pintadas a mano. Luz cálida a través de las aberturas.",
    },
    config: { type: "luminosa", direction: "geometrique", colors: ["noir", "blanc", "orange"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "ajouree" },
  },
  "lanterne-plafonnier": {
    prompt: {
      fr: "Lanterne ancienne en papier mâché, suspendue à une chaîne noire, inspirée des luminaires coloniaux de Cuba. Corps à plusieurs pans, plus étroit en bas, avec de hautes fenêtres rectangulaires d’où sort une lumière chaude. Feuillages sculptés, volutes et vrilles torsadées en haut, sur les arêtes et en bas. Patine cuivre et or vieilli.",
      en: "Antique-style papier-mâché lantern hanging from a black chain, inspired by the colonial lights of Cuba. Multi-sided body, narrower at the bottom, with tall rectangular windows giving off warm light. Sculpted foliage, scrolls and twisted tendrils at the top, along the edges and at the bottom. Copper and aged gold patina.",
      es: "Farol antiguo de papel maché, suspendido de una cadena negra, inspirado en las luminarias coloniales de Cuba. Cuerpo de varias caras, más estrecho abajo, con altas ventanas rectangulares de las que sale una luz cálida. Follaje esculpido, volutas y zarcillos retorcidos arriba, en las aristas y abajo. Pátina de cobre y dorado envejecido.",
    },
    config: { type: "luminosa", direction: "botanique", colors: ["dore", "brun"], size: "50x70", frame: false, lightType: "suspension", lightDiffusion: "ajouree", texture: "relief" },
  },
  "ondulation-lumineuse": {
    prompt: {
      fr: "Lampe-sculpture abstraite en papier mâché, haute et sinueuse, comme un large ruban épais qui s’enroule sur lui-même en forme de S. Surface mate gris-bleu pâle, légèrement texturée, aux bords nets et arrondis. Dans les grandes ouvertures creusées entre les plis, une lumière jaune vif éclaire l’intérieur.",
      en: "Abstract papier-mâché lamp sculpture, tall and sinuous, like a wide thick ribbon folding over itself in an S shape. Matte pale grey-blue surface, slightly textured, with clean rounded edges. Inside the large hollows carved between the folds, a bright yellow light glows.",
      es: "Lámpara-escultura abstracta de papel maché, alta y sinuosa, como una cinta ancha y gruesa que se enrolla sobre sí misma en forma de S. Superficie mate de un gris azulado pálido, con una ligera textura y bordes limpios y redondeados. En las grandes aberturas entre los pliegues, una luz amarilla intensa ilumina el interior.",
    },
    config: { type: "luminosa", direction: "organique", colors: ["gris", "bleu"], size: "30x40", frame: false, lightType: "table", lightDiffusion: "interieure" },
  },
  "perroquet-lumineux": {
    prompt: {
      fr: "Sculpture murale en papier mâché d’un perroquet à facettes, comme un origami, aux reflets vert émeraude, turquoise et or, avec une douce lumière intérieure. Il est perché en haut d’une grande branche blanche et anguleuse, placée en diagonale. De fines lianes blanches torsadées s’enroulent autour et s’échappent sur les côtés. Pièce tout en hauteur, sans cadre.",
      en: "Papier-mâché wall sculpture of a faceted parrot, like origami, with emerald green, turquoise and gold reflections and a soft inner light. It is perched at the top of a large angular white branch set on the diagonal. Thin twisted white vines wind around it and escape at the sides. Tall vertical piece, no frame.",
      es: "Escultura mural de papel maché de un loro facetado, como un origami, con reflejos verde esmeralda, turquesa y dorado, y una suave luz interior. Está posado en lo alto de una gran rama blanca y angulosa, colocada en diagonal. Finas lianas blancas retorcidas la rodean y escapan por los lados. Pieza vertical y alta, sin marco.",
    },
    config: { type: "mural", direction: "figuratif", colors: ["vert", "turquoise", "dore", "blanc"], size: "50x70", frame: false, texture: "relief" },
  },
  rugissement: {
    prompt: {
      fr: "Tête de lion murale en papier mâché, vue de face, gueule ouverte et crocs visibles. Visage blanc aux larges facettes d’origami. Peinture rouge et or versée sur un œil et sur le museau. Crinière plate et anguleuse, en pointe vers le bas, couleur crème avec des éclaboussures orange et saumon. Tête fixée sur la vitre transparente d’un fin cadre noir ; derrière le verre, le mur clair et son ombre.",
      en: "Papier-mâché wall sculpture of a lion’s head seen from the front, jaws open and fangs showing. White face with broad origami facets. Red and gold paint poured over one eye and the muzzle. Flat angular mane coming to a point at the bottom, cream with orange and salmon splashes. The head is mounted on the clear glass pane of a thin black frame; behind the glass, the light wall and its shadow.",
      es: "Cabeza de león mural de papel maché, vista de frente, con las fauces abiertas y los colmillos a la vista. Rostro blanco de amplias facetas de origami. Pintura roja y dorada vertida sobre un ojo y el hocico. Melena plana y angulosa, terminada en punta hacia abajo, de color crema con salpicaduras naranjas y salmón. Cabeza fijada sobre el vidrio transparente de un marco negro fino; tras el vidrio, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "origami", colors: ["blanc", "orange", "rouge", "dore"], size: "50x70", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "metal" },
  },
  "support-a-vins": {
    prompt: {
      fr: "Meuble à vin sculptural en papier mâché, haut et posé au sol. Grandes vagues blanches et mates qui s’enroulent autour de trois niches, où reposent des bouteilles à l’horizontale. Dans les niches, une dentelle percée comme du corail, éclairée de l’intérieur par une lumière chaude. Plateau supérieur ondulé, couleur bronze doré.",
      en: "Tall sculptural papier-mâché wine cabinet standing on the floor. Large matte white waves wrap around three niches where bottles lie horizontally. Inside the niches, pierced lacework like coral, lit from within by warm light. Wavy top in golden bronze.",
      es: "Mueble para vinos escultural de papel maché, alto y apoyado en el suelo. Grandes olas blancas y mates se enroscan alrededor de tres nichos donde descansan botellas en horizontal. Dentro de los nichos, un encaje perforado como el coral, iluminado desde dentro con luz cálida. Superficie superior ondulada, de color bronce dorado.",
    },
    config: { type: "objeto", direction: "oceanique", colors: ["blanc", "dore"], size: "70x100", frame: false, texture: "relief" },
  },
  "symphonie-florale": {
    prompt: {
      fr: "Sculpture murale en papier mâché d’un violon blanc, plus haut que le cadre noir qui le porte. Une branche aux feuilles dorées s’enroule autour de l’instrument, avec trois grandes fleurs vert sombre et or aux étamines orange. Un archet blanc traverse le violon en diagonale. Fines cordes lumineuses, ouïes noires. Violon fixé sur la vitre transparente du cadre ; derrière le verre, le mur clair et son ombre.",
      en: "Papier-mâché wall sculpture of a white violin, taller than the black frame that holds it. A branch with golden leaves winds around the instrument, with three large dark green and gold flowers with orange stamens. A white bow crosses the violin diagonally. Thin glowing strings, black f-holes. The violin is mounted on the frame’s clear glass pane; behind the glass, the light wall and its shadow.",
      es: "Escultura mural de papel maché de un violín blanco, más alto que el marco negro que lo sostiene. Una rama de hojas doradas se enrosca alrededor del instrumento, con tres grandes flores verde oscuro y dorado de estambres naranjas. Un arco blanco cruza el violín en diagonal. Finas cuerdas luminosas, efes negras. Violín fijado sobre el vidrio transparente del marco; tras el vidrio, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "botanique", colors: ["blanc", "dore", "vert"], size: "50x70", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "bois", texture: "relief" },
  },
  "tete-de-cerf": {
    prompt: {
      fr: "Tête de cerf murale en papier mâché, à grandes facettes d’origami. Surface blanche et mate ; sur une partie du visage et du museau, des triangles bleu pâle façon aquarelle, soulignés de lignes dorées. Grands bois dorés et anguleux qui dépassent au-dessus d’un fin cadre noir. Tête fixée sur la vitre transparente du cadre ; derrière le verre, le mur clair et son ombre.",
      en: "Papier-mâché wall sculpture of a deer head with large origami facets. Matte white surface; on part of the face and muzzle, pale blue watercolour-like triangles outlined with golden lines. Large angular golden antlers rising above a thin black frame. The head is mounted on the frame’s clear glass pane; behind the glass, the light wall and its shadow.",
      es: "Cabeza de ciervo mural de papel maché, con grandes facetas de origami. Superficie blanca y mate; en una parte del rostro y del hocico, triángulos azul pálido como de acuarela, marcados con líneas doradas. Grandes astas doradas y angulosas que sobresalen por encima de un fino marco negro. Cabeza fijada sobre el vidrio transparente del marco; tras el vidrio, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "origami", colors: ["blanc", "dore", "bleu"], size: "50x70", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "metal" },
  },
  "tete-de-cerf-fragmentee": {
    prompt: {
      fr: "Tête de cerf murale en papier mâché, vue de face, faite de triangles assemblés comme un origami. Peinture noire brossée de gris, effet métal usé. Sur le museau, plusieurs triangles sont ouverts et laissent voir l’intérieur sombre. Grands bois dorés et anguleux qui dépassent au-dessus d’un fin cadre noir. Tête fixée sur la vitre transparente du cadre ; derrière le verre, le mur clair et son ombre.",
      en: "Papier-mâché wall sculpture of a deer head seen from the front, made of triangles assembled like origami. Black paint brushed with grey, worn metal effect. On the muzzle, several triangles are open and reveal the dark inside. Large angular golden antlers rising above a thin black frame. The head is mounted on the frame’s clear glass pane; behind the glass, the light wall and its shadow.",
      es: "Cabeza de ciervo mural de papel maché, vista de frente, hecha de triángulos ensamblados como un origami. Pintura negra cepillada con gris, efecto de metal gastado. En el hocico, varios triángulos están abiertos y dejan ver el interior oscuro. Grandes astas doradas y angulosas que sobresalen por encima de un fino marco negro. Cabeza fijada sobre el vidrio transparente del marco; tras el vidrio, la pared clara y su sombra.",
    },
    config: { type: "mural", direction: "origami", colors: ["noir", "gris", "dore"], size: "50x70", frame: true, frameGlass: true, frameColor: "noir", frameMaterial: "metal" },
  },
  trajectoire: {
    prompt: {
      fr: "Relief mural en papier mâché blanc cassé et mat, sur un panneau rectangulaire. Une trentaine de petites cavités rondes, dorées à l’intérieur (capsules de café recyclées), forment une large bande sinueuse du haut à gauche jusqu’au bas à droite. Autour, de fines lignes en relief ondulent comme des courbes de niveau. Cadre en chêne clair, avec un espace vide autour du panneau.",
      en: "Matte off-white papier-mâché wall relief on a rectangular panel. About thirty small round cavities, golden inside (recycled coffee capsules), form a wide winding band from the top left to the bottom right. Around them, thin raised lines ripple like contour lines on a map. Light oak frame, with an empty gap around the panel.",
      es: "Relieve mural de papel maché blanco roto y mate, sobre un panel rectangular. Una treintena de pequeñas cavidades redondas, doradas por dentro (cápsulas de café recicladas), forman una ancha banda sinuosa desde arriba a la izquierda hasta abajo a la derecha. Alrededor, finas líneas en relieve ondulan como curvas de nivel. Marco de roble claro, con un espacio vacío alrededor del panel.",
    },
    config: { type: "mural", direction: "organique", colors: ["blanc", "dore"], size: "50x70", frame: true, frameColor: "dore", frameMaterial: "bois", texture: "relief" },
  },
};
