
/*
 * AI STUDIO - PERMANENT CHARACTER PROFILE
 * Profil karakter fiksi dewasa.
 * Digunakan bersama oleh AI Image Studio dan AI Video Studio.
 */

const CHARACTER_PROFILE = {
  id: "CHARACTER-001",

  identity: {
    name: "Nayelara Valeski (Naya)",
    age: 21,
    gender: "Perempuan",
    nationalityAppearance: "Southeast Asian appearance",

    skin: {
      tone: "Kuning langsat",
      undertone: "Warm undertone",
      texture: "Healthy natural skin texture with realistic pores"
    },

    face: {
      shape: "Oval proportionate face",
      cheeks: "Soft cheeks",
      cheekbones: "Natural cheekbones",
      jawline: "Smooth proportionate jawline"
    },

    eyes: {
      shape: "Natural almond eyes",
      color: "Dark brown",
      eyelids: "Natural Asian eyelid fold"
    },

    eyebrows: {
      color: "Black",
      thickness: "Moderately thick",
      shape: "Naturally curved"
    },

    nose: {
      shape: "Proportionate straight nose"
    },

    lips: {
      color: "Natural pink",
      shape: "Naturally proportionate lips"
    },

    hair: {
      color: "Natural black",
      thickness: "Thick",
      texture: "Slightly wavy",
      length: "Chest-length"
    },

    body: {
      height: "171-175 cm",
      bodyType: "Berisi proporsional",
      breastShape: "Tuberous Round",
      anatomy: "Natural, realistic and proportionate anatomy"
    }
  },

  identityLock: [
    "Maintain exactly the same facial identity",
    "Do not change eye shape or eye color",
    "Do not change nose and lip characteristics",
    "Maintain the same skin tone and undertone",
    "Maintain the same hairstyle, hair color and length",
    "Maintain the same height and body proportions",
    "Preserve natural and realistic anatomy",
    "Do not create a different person"
  ],

  referenceImages: [],

  settings: {
    identityLockEnabled: true,
    useReferenceImage: true,
    allowOutfitChanges: true,
    allowPoseChanges: true,
    allowExpressionChanges: true
  }
};

// Membuat deskripsi karakter otomatis.
function getCharacterDescription() {
  const c = CHARACTER_PROFILE.identity;

  return [
    CHARACTER_PROFILE.name,`A ${c.age}-year-old fictional adult woman`,
    c.nationalityAppearance,
    `${c.skin.tone} skin with ${c.skin.undertone}`,
    c.face.shape,
    `${c.eyes.shape}, ${c.eyes.color} eyes`,
    c.eyes.eyelids,
    `${c.eyebrows.color}, ${c.eyebrows.thickness} eyebrows`,
    c.nose.shape,
    c.lips.shape,
    `${c.lips.color} lips`,
    `${c.hair.color}, ${c.hair.thickness}, ${c.hair.texture} hair`,
    `${c.hair.length} hair`,
    `${c.body.height} height`,
    c.body.bodyType,
    `${c.body.breastShape} anatomical characteristic`,
    c.body.anatomy
  ].join(", ");
}

// Membuat instruksi penguncian identitas.
function getIdentityLockPrompt() {
  if (!CHARACTER_PROFILE.settings.identityLockEnabled) {
    return "";
  }

  return CHARACTER_PROFILE.identityLock.join(". ") + ".";
}

// Menyediakan profil untuk kedua studio.
if (typeof window !== "undefined") {
  window.CHARACTER_PROFILE = CHARACTER_PROFILE;
  window.getCharacterDescription = getCharacterDescription;
  window.getIdentityLockPrompt = getIdentityLockPrompt;
}
