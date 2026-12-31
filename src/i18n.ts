import { createInstance } from 'i18next'
import type { Language } from './domain/models'

export const nativeNames = { DE: 'Deutsch', EN: 'English', ES: 'Español', HE: 'עברית' }
export const languageCodes = Object.keys(nativeNames) as Language[]

export function detectLanguage(preferences: readonly string[]): Language {
  for (const locale of preferences) {
    const code = locale.split('-')[0].toUpperCase()
    const match = languageCodes.find(language => language === code)
    if (match) return match
  }
  return 'DE'
}

const de = {
  synonyms: 'Synonyme (mit / trennen)', answerCount: '{{count}} gesuchte Zielwörter',
  newCard: 'Neue Karte', word: 'Zielwort', translationLanguage: 'Übersetzungssprache',
  article: 'Artikel', wordType: 'Wortart', optional: 'Optional',
  saveCard: 'Karte speichern', card: 'Karte', requiredWords: 'Bitte gib ein Wort und eine Übersetzung ein.',
  NOUN: 'Nomen (Substantiv)', VERB: 'Verb', ADJECTIVE: 'Adjektiv',
  ADVERB: 'Adverb', PRONOUN: 'Pronomen', PREPOSITION: 'Präposition',
  CONJUNCTION: 'Konjunktion', ARTICLE: 'Artikel', OTHER: 'Sonstiges',
  learn: 'Lernen', library: 'Karten', stats: 'Statistik',
  openCard: 'Zur Karte', resultCount: 'Treffer · {{count}}',
  search: 'Wortanfang in allen Sprachen', edit: 'Bearbeiten', remove: 'Löschen',
  deleteQuestion: '„{{word}}“ und alle bisherigen Bewertungen löschen?', duplicate: 'Dieses Wort ist bereits vorhanden', keep: 'Trotzdem speichern',
  forms: 'Verbformen', rate: 'Wie gut war deine Antwort?', wrong: 'Falsch',
  correct: 'Richtig', switchDirection: 'Richtung wechseln', all: 'Beide Richtungen',
  total: 'Karten insgesamt', today: 'Heute geübt', average: 'Durchschnitt',
  distribution: 'Bewertungen', trend: 'Tagesdurchschnitt', mistakes: 'Häufige Fehler',
  noData: 'Noch keine Daten', empty: 'Keine Karten gefunden', reviewCount: 'Fehlversuche',
  close: 'Schließen',
  title: 'Vokabelkarten', ui: 'Sprache der Oberfläche', dark: 'Dunkelmodus', light: 'Hellmodus',
  DE: 'Deutsch', EN: 'Englisch', ES: 'Spanisch', HE: 'Hebräisch',
  loading: 'Sprachen werden geladen …',
  loadError: 'Lokaler Speicher nicht verfügbar. Bitte prüfe die Browsereinstellungen und lade die Seite neu.',
  saveError: 'Speichern fehlgeschlagen. Bitte versuche es erneut oder lade die Seite neu.',
  manage: 'Sprachen verwalten', step: 'Schritt {{step}} von 2',
  targetQuestion: 'Welche Sprache möchtest du lernen?', originQuestion: 'Welche Sprachen kannst du schon?',
  targetHint: 'Wähle eine Zielsprache für deine Vokabelkarten.',
  originHint: 'Wähle die Sprachen für deine Übersetzungen. Du kannst später weitere hinzufügen.',
  lock: 'Nach dem Speichern kannst du die Zielsprache nicht mehr ändern.',
  confirm: 'Nach dem Speichern bleibt {{name}} deine Zielsprache.',
  locked: 'Deine Zielsprache ist auf {{name}} festgelegt.',
  cancel: 'Abbrechen', back: 'Zurück', next: 'Weiter', saving: 'Speichert …', save: 'Speichern',
  translation: 'Übersetzung', example: 'Beispielkarte', flip: 'Karte umdrehen', return: 'Zurück zum Wort',
  target: 'Zielsprache: {{name}}', origins: 'Übersetzungen: {{names}}', none: 'Noch keine',
}

type Messages = typeof de
const en: Messages = {
  synonyms: 'Synonyms (separate with /)', answerCount: '{{count}} target words to guess',
  newCard: 'New card', word: 'Word', translationLanguage: 'Translation language',
  article: 'Article', wordType: 'Part of speech', optional: 'Optional',
  saveCard: 'Save card', card: 'Card', requiredWords: 'Enter a word and a translation.',
  NOUN: 'Noun', VERB: 'Verb', ADJECTIVE: 'Adjective',
  ADVERB: 'Adverb', PRONOUN: 'Pronoun', PREPOSITION: 'Preposition',
  CONJUNCTION: 'Conjunction', ARTICLE: 'Article', OTHER: 'Other',
  learn: 'Study', library: 'Cards', stats: 'Statistics',
  openCard: 'Study', resultCount: 'Results · {{count}}',
  search: 'Word prefix in any language', edit: 'Edit', remove: 'Delete',
  deleteQuestion: 'Delete “{{word}}” and all its ratings?', duplicate: 'This word already exists', keep: 'Save anyway',
  forms: 'Verb forms', rate: 'How well did you do?', wrong: 'Incorrect',
  correct: 'Correct', switchDirection: 'Switch direction', all: 'Both directions',
  total: 'Total cards', today: 'Studied today', average: 'Average',
  distribution: 'Ratings', trend: 'Daily average', mistakes: 'Frequent mistakes',
  noData: 'No data yet', empty: 'No cards found', reviewCount: 'Mistakes',
  close: 'Close',
  title: 'Vocabulary cards', ui: 'Interface language', dark: 'Dark mode', light: 'Light mode',
  DE: 'German', EN: 'English', ES: 'Spanish', HE: 'Hebrew',
  loading: 'Loading languages…',
  loadError: 'Local storage unavailable. Check your browser settings and reload the page.',
  saveError: 'Could not save. Try again or reload the page.',
  manage: 'Manage languages', step: 'Step {{step}} of 2',
  targetQuestion: 'Which language do you want to learn?', originQuestion: 'Which languages do you already know?',
  targetHint: 'Choose a language to learn with your cards.',
  originHint: 'Choose the languages for your translations. You can add more later.',
  lock: 'You cannot change your target language after saving.',
  confirm: 'Once saved, {{name}} will remain your target language.',
  locked: 'Your target language is set to {{name}}.',
  cancel: 'Cancel', back: 'Back', next: 'Continue', saving: 'Saving…', save: 'Save',
  translation: 'Translation', example: 'Sample card', flip: 'Flip card', return: 'Back to word',
  target: 'Target language: {{name}}', origins: 'Translations: {{names}}', none: 'None yet',
}

const es: Messages = {
  synonyms: 'Sinónimos (separar con /)', answerCount: '{{count}} palabras por adivinar',
  newCard: 'Nueva tarjeta', word: 'Palabra', translationLanguage: 'Idioma de traducción',
  article: 'Artículo', wordType: 'Categoría gramatical', optional: 'Opcional',
  saveCard: 'Guardar tarjeta', card: 'Tarjeta', requiredWords: 'Escribe una palabra y su traducción.',
  NOUN: 'Sustantivo', VERB: 'Verbo', ADJECTIVE: 'Adjetivo',
  ADVERB: 'Adverbio', PRONOUN: 'Pronombre', PREPOSITION: 'Preposición',
  CONJUNCTION: 'Conjunción', ARTICLE: 'Artículo', OTHER: 'Otros',
  learn: 'Estudiar', library: 'Tarjetas', stats: 'Estadísticas',
  openCard: 'Practicar', resultCount: 'Resultados · {{count}}',
  search: 'Inicio de palabra en cualquier idioma', edit: 'Editar', remove: 'Eliminar',
  deleteQuestion: '¿Eliminar «{{word}}» y todas sus valoraciones?', duplicate: 'Esta palabra ya existe', keep: 'Guardar de todos modos',
  forms: 'Formas verbales', rate: '¿Cómo te ha ido?', wrong: 'Incorrecto',
  correct: 'Correcto', switchDirection: 'Cambiar dirección', all: 'Ambas direcciones',
  total: 'Total de tarjetas', today: 'Estudiadas hoy', average: 'Media',
  distribution: 'Valoraciones', trend: 'Media diaria', mistakes: 'Errores frecuentes',
  noData: 'Sin datos todavía', empty: 'No se encontraron tarjetas', reviewCount: 'Errores',
  close: 'Cerrar',
  title: 'Tarjetas de vocabulario', ui: 'Idioma de la interfaz', dark: 'Modo oscuro', light: 'Modo claro',
  DE: 'Alemán', EN: 'Inglés', ES: 'Español', HE: 'Hebreo',
  loading: 'Cargando idiomas…',
  loadError: 'El almacenamiento local no está disponible. Revisa la configuración del navegador y vuelve a cargar la página.',
  saveError: 'No se pudo guardar. Vuelve a intentarlo o recarga la página.',
  manage: 'Gestionar idiomas', step: 'Paso {{step}} de 2',
  targetQuestion: '¿Qué idioma quieres aprender?', originQuestion: '¿Qué idiomas conoces?',
  targetHint: 'Elige el idioma que quieres practicar con tus tarjetas.',
  originHint: 'Elige los idiomas para tus traducciones. Puedes añadir más después.',
  lock: 'Una vez guardado, no podrás cambiar el idioma de aprendizaje.',
  confirm: 'Al guardar, el idioma de aprendizaje quedará fijado en {{name}}.',
  locked: 'El idioma de aprendizaje está fijado en {{name}}.',
  cancel: 'Cancelar', back: 'Atrás', next: 'Continuar', saving: 'Guardando…', save: 'Guardar',
  translation: 'Traducción', example: 'Tarjeta de ejemplo', flip: 'Girar tarjeta', return: 'Volver a la palabra',
  target: 'Idioma de aprendizaje: {{name}}', origins: 'Traducciones: {{names}}', none: 'Ninguna todavía',
}

const he: Messages = {
  synonyms: 'מילים נרדפות (להפריד באמצעות /)', answerCount: 'מספר המילים לניחוש {{count}}',
  newCard: 'כרטיסייה חדשה', word: 'מילה', translationLanguage: 'שפת התרגום',
  article: 'תווית יידוע', wordType: 'חלק דיבר', optional: 'לא חובה',
  saveCard: 'שמירת כרטיסייה', card: 'כרטיסייה', requiredWords: 'יש להזין מילה ותרגום.',
  NOUN: 'שם עצם', VERB: 'פועל', ADJECTIVE: 'שם תואר',
  ADVERB: 'תואר הפועל', PRONOUN: 'כינוי גוף', PREPOSITION: 'מילת יחס',
  CONJUNCTION: 'מילת קישור', ARTICLE: 'תווית יידוע', OTHER: 'אחר',
  learn: 'לימוד', library: 'כרטיסיות', stats: 'סטטיסטיקה',
  openCard: 'תרגול', resultCount: 'תוצאות · {{count}}',
  search: 'תחילת מילה בכל השפות', edit: 'עריכה', remove: 'מחיקה',
  deleteQuestion: 'למחוק את ״{{word}}״ ואת כל הדירוגים שלה?', duplicate: 'המילה כבר קיימת', keep: 'שמירה בכל זאת',
  forms: 'צורות הפועל', rate: 'איך הייתה התשובה שלך?', wrong: 'שגוי',
  correct: 'נכון', switchDirection: 'החלפת כיוון', all: 'שני הכיוונים',
  total: 'סך הכרטיסיות', today: 'תרגול היום', average: 'ממוצע',
  distribution: 'דירוגים', trend: 'ממוצע יומי', mistakes: 'טעויות נפוצות',
  noData: 'אין עדיין נתונים', empty: 'לא נמצאו כרטיסיות', reviewCount: 'טעויות',
  close: 'סגירה',
  title: 'כרטיסיות מילים', ui: 'שפת הממשק', dark: 'מצב כהה', light: 'מצב בהיר',
  DE: 'גרמנית', EN: 'אנגלית', ES: 'ספרדית', HE: 'עברית',
  loading: 'השפות בטעינה…',
  loadError: 'האחסון המקומי אינו זמין. יש לבדוק את הגדרות הדפדפן ולטעון מחדש את הדף.',
  saveError: 'השמירה נכשלה. אפשר לנסות שוב או לטעון מחדש את הדף.',
  manage: 'ניהול שפות', step: 'שלב {{step}} מתוך 2',
  targetQuestion: 'איזו שפה תרצו ללמוד?', originQuestion: 'אילו שפות אתם כבר יודעים?',
  targetHint: 'בחרו את השפה שתרצו לתרגל בעזרת הכרטיסיות.',
  originHint: 'בחרו את השפות לתרגום. אפשר להוסיף שפות נוספות בהמשך.',
  lock: 'לא ניתן לשנות את שפת הלימוד לאחר השמירה.',
  confirm: 'לאחר השמירה שפת הלימוד תהיה {{name}} ולא ניתן יהיה לשנות אותה.',
  locked: 'שפת הלימוד שנקבעה היא {{name}}.',
  cancel: 'ביטול', back: 'חזרה', next: 'המשך', saving: 'שומר…', save: 'שמירה',
  translation: 'תרגום', example: 'כרטיסייה לדוגמה', flip: 'הפיכת הכרטיסייה', return: 'חזרה למילה',
  target: 'שפת הלימוד: {{name}}', origins: 'תרגומים: {{names}}', none: 'אין עדיין',
}

export function createTranslations(language: Language) {
  const instance = createInstance()
  // All resources ship with the app, so changing language needs no network request.
  void instance.init({
    lng: language.toLowerCase(), fallbackLng: 'de', initAsync: false,
    interpolation: { escapeValue: false },
    resources: {
      de: { translation: de }, en: { translation: en },
      es: { translation: es }, he: { translation: he },
    },
  })
  return instance
}
