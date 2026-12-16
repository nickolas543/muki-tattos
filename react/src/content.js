// ===== Todo el contenido de la página en un solo lugar =====
// Textos, contacto, trabajos y opciones del formulario. Cambiá acá y no hace falta tocar los componentes.

export const CONTACTO = {
  whatsapp: '51902690132', // solo números, con código de país
  instagram: 'ink.by.muki', // usuario sin @
  direccion: '', // aparece en el pie. Vacío = "Turnos con cita previa"
};

export const MARCA = { nombre: 'Muki', resaltado: 'Tattoo' };

export const IMAGENES = {
  // Portada: fondo con halo de luz, la mano con la máquina (recorte), humo adelante y el monograma MK
  s1: { bg: 'portada-fondo.webp', mano: 'portada-mano.webp', near: 'portada-humo.webp', logo: 'logo-mk.webp' },
  s2: { bg: 's2-fondo.webp', mid: 's2-camilla.webp', near: 's2-lampara.webp' },
  s3: { bg: 's3-fondo.webp', near: 's3-tintas.webp' },
  s4: { bg: 's4-fondo.webp', near: 's4-maquina.webp' },
  // Final: espalda tatuada de fondo y humo adelante (el logo, la línea y la frase se arman con código)
  s6: { bg: 's6-espalda.webp', near: 's6-humo.webp' },
  reserva: 's3-fondo.webp',
};

// Indicador de secciones (al costado derecho). "id" es la parte del recorrido a la que lleva cada punto.
export const SECCIONES = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'estudio', label: 'Servicio' },
  { id: 'diseno', label: 'Diseño' },
  { id: 'tecnica', label: 'Técnica' },
  { id: 'trabajos', label: 'Trabajos' },
  { id: 'preguntas', label: 'Preguntas' },
  { id: 'contacto', label: 'Contacto' },
];

export const ESCENAS = {
  s1: {
    alt: 'Mano con guante negro sosteniendo una máquina de tatuar',
    eyebrow: 'Estudio de tatuajes',
    sub: 'Tinta, oficio y paciencia. Piezas únicas dibujadas a mano.',
  },
  s2: {
    alt: 'Interior del estudio con estantes, plantas y láminas enmarcadas',
    eyebrow: 'El servicio',
    titulo: 'Tu tatuaje,',
    resaltado: 'en tu casa',
    texto: 'Muki va a tu domicilio con todo lo necesario, para que te tatúes cómodo, en tu espacio y sin apuros.',
  },
  s3: {
    alt: 'Mesa de dibujo con bocetos de una golondrina, una serpiente y flores',
    eyebrow: 'El diseño',
    titulo: 'Cada pieza empieza',
    resaltado: 'en papel',
    texto: 'Nada sale de un catálogo. Escuchamos tu idea, la dibujamos a mano y la ajustamos contigo hasta que sea exactamente tuya.',
  },
  s4: {
    alt: 'Mesa de trabajo cubierta con film y vasitos de tinta',
    eyebrow: 'La técnica',
    titulo: 'Precisión en',
    resaltado: 'cada línea',
    texto: 'Agujas descartables, superficies cubiertas y todo esterilizado en cada sesión. Técnica cuidada para que tu tatuaje cicatrice bien y dure.',
  },
  galeria: {
    eyebrow: 'Portfolio',
    titulo: 'Trabajos',
    texto: 'Algunas piezas recientes del estudio. Toca cualquiera para verla grande.',
  },
  // EDITAR: si tenés precios de referencia, monto de la seña o algo propio del estudio, sumalo acá
  preguntas: {
    eyebrow: 'Antes de reservar',
    titulo: 'Preguntas',
    resaltado: 'frecuentes',
    texto: '¿Te quedó otra duda? Escríbenos y te respondemos por WhatsApp.',
    lista: [
      ['¿Cuánto cuesta un tatuaje?', 'Depende del tamaño, la zona y el nivel de detalle. Cuéntanos tu idea y te pasamos un presupuesto sin compromiso por WhatsApp.'],
      ['¿Cómo reservo un turno?', 'Escríbenos con tu idea, la zona y el tamaño aproximado. Diseñamos juntos el boceto, te pasamos el presupuesto y el turno se confirma con una seña.'],
      ['¿Puedo llevar mi propio diseño?', 'Sí. Trae tu idea, una referencia o un dibujo y lo adaptamos a tu cuerpo y al estilo del estudio, para que quede único.'],
      ['¿Dónde nos ubicamos?', 'El servicio es a domicilio: Muki va a tu casa para que vivas una experiencia más cómoda, en tu propio espacio. Escríbenos por WhatsApp con tu dirección y coordinamos el día y la hora.'],
      ['¿Cómo lo cuido después?', 'Lávalo con agua tibia y jabón neutro, sécalo con suavidad y ponle una capa fina de crema cicatrizante. Nada de sol, piscina ni mar hasta que cicatrice, y no te rasques. Al terminar te explicamos todo paso a paso.'],
      ['¿Desde qué edad me puedo tatuar?', 'Solo tatuamos a mayores de 18 años.'],
    ],
  },
  s6: {
    alt: 'Espalda con un gran tatuaje de estilo japonés: olas, flores y una máscara',
    lema: 'Tinta, oficio y paciencia.',
    pie: ['Muki Tattoo', null, 'Mayores de 18 años'], // null = dirección o "Turnos con cita previa"
  },
};

// Trabajos de la galería: "mini" es la miniatura liviana de la tarjeta, "full" la original del visor
export const TRABAJOS = [
  { id: 'g1', alt: 'Personaje anime en línea negra sobre el antebrazo', cap: 'Anime · línea negra' },
  { id: 'g2', alt: 'Símbolo en blackwork en la espalda alta', cap: 'Símbolo · blackwork' },
  { id: 'g3', alt: 'Daga ornamental en la pantorrilla', cap: 'Daga · negro y grises' },
  { id: 'g4', alt: 'Trompo girando en negro y grises', cap: 'Trompo · sombreado' },
  { id: 'g5', alt: 'Dos manos a punto de tocarse en línea fina', cap: 'Manos · línea fina' },
  { id: 'g6', alt: 'Daga, gato alado y luna en blackwork', cap: 'Daga, gato y luna · blackwork' },
].map((t) => ({ ...t, mini: `mini/${t.id}.jpg`, full: `${t.id}.webp` }));

export const RESERVA = {
  cita: ['Cada pieza empieza', 'en papel'],
  beneficios: ['Diseño propio, dibujado a mano', 'Presupuesto sin compromiso', 'Te respondemos por WhatsApp'],
  zonas: ['Antebrazo', 'Brazo', 'Hombro', 'Espalda', 'Pecho', 'Costillas', 'Pierna', 'Mano', 'Otra'],
  tamanos: [
    { value: 'Chico (hasta 7 cm)', dot: 's', b: 'Chico', small: 'hasta 7 cm' },
    { value: 'Mediano (7 a 15 cm)', dot: 'm', b: 'Mediano', small: '7 a 15 cm' },
    { value: 'Grande (más de 15 cm)', dot: 'l', b: 'Grande', small: 'más de 15 cm' },
    { value: 'No sé todavía', dot: 'q', b: 'No sé', small: 'lo vemos juntos', mark: '?' },
  ],
  mensaje: (d) => `Hola Muki! Soy ${d.nombre}. Me quiero tatuar: ${d.idea}. Zona: ${d.zona}. Tamaño: ${d.tamano}.`,
};
