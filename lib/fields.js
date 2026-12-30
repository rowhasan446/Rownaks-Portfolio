// One description of every kind of entry. The admin form is drawn from it and the server validates against it.
const title = { id: 'title', label: 'Title', type: 'text', max: 90, required: true };
const key = { id: 'key', label: 'Short name', type: 'key', max: 40, hint: 'One unique word for this entry. Leave blank to make it from the title.' };
const org = { id: 'org', label: 'Organisation', type: 'text', max: 120 };
const from = { id: 'from', label: 'From', type: 'month', required: true, hint: 'Year or year and month, such as 2025 or 2025-02' };
const to = { id: 'to', label: 'To', type: 'month', hint: 'Leave blank if it is still going' };
const text = { id: 'text', label: 'Description', type: 'area', max: 1200 };
const facts = { id: 'facts', label: 'Highlights, one per line', type: 'lines', max: 8 };
const stack = { id: 'stack', label: 'Skills used', type: 'skills', hint: 'Missing one? Add it under Skills first.' };

export const KINDS = {
  Project: {
    name: 'Projects',
    fields: [
      title,
      key,
      text,
      facts,
      stack,
      { id: 'link', label: 'Live link', type: 'url' },
      { id: 'code', label: 'Code link', type: 'url' },
      { id: 'img', label: 'Screenshot', type: 'image', hint: 'Shown on the project card, its cartridge and the console. Wide pictures work best.' },
      { id: 'col', label: 'Cartridge colour', type: 'color' },
      {
        id: 'demo',
        label: 'What the console plays',
        type: 'select',
        options: [
          ['', 'The screenshot and a spec sheet'],
          ['kromo', 'Clinic queue'],
          ['dialedger', 'Quantum kernel'],
          ['interlock', 'Factory junction'],
          ['moonstruck', 'Tanpura strings'],
        ],
      },
    ],
  },
  Research: {
    name: 'Research',
    fields: [
      title,
      key,
      { id: 'authors', label: 'Authors', type: 'text', max: 300 },
      { id: 'venue', label: 'Journal or conference', type: 'text', max: 200 },
      { id: 'year', label: 'Year', type: 'month' },
      {
        id: 'status',
        label: 'Status',
        type: 'select',
        options: [
          ['', 'Do not show'],
          ['Published', 'Published'],
          ['Accepted', 'Accepted'],
          ['Under review', 'Under review'],
          ['Preprint', 'Preprint'],
          ['Thesis', 'Thesis'],
          ['In progress', 'In progress'],
        ],
      },
      { ...text, label: 'Summary' },
      facts,
      stack,
      { id: 'pdf', label: 'Paper', type: 'pdf' },
      { id: 'link', label: 'Link or DOI address', type: 'url' },
      {
        id: 'exhibit',
        label: 'Interactive exhibit',
        type: 'select',
        options: [
          ['', 'None'],
          ['duplicates', 'Remove the duplicate rows'],
        ],
      },
      { id: 'rows', label: 'Rows in the dataset', type: 'number', min: 10, max: 1000, when: 'exhibit' },
      { id: 'copies', label: 'Duplicate rows', type: 'number', min: 1, max: 1000, when: 'exhibit' },
      { id: 'before', label: 'Accuracy with duplicates, %', type: 'number', min: 0, max: 100, when: 'exhibit' },
      { id: 'after', label: 'Accuracy without them, %', type: 'number', min: 0, max: 100, when: 'exhibit' },
      { id: 'tested', label: 'Which model that was', type: 'text', max: 60, when: 'exhibit' },
      { id: 'chart', label: 'Chart heading', type: 'text', max: 90, when: 'exhibit' },
      { id: 'models', label: 'Models, one per line: name, accuracy, spread. Add * to highlight.', type: 'lines', max: 14, when: 'exhibit' },
    ],
  },
  Experience: {
    name: 'Experience',
    fields: [
      title,
      key,
      org,
      from,
      to,
      text,
      {
        id: 'art',
        label: 'Live drawing',
        type: 'select',
        options: [
          ['browser', 'Website building itself'],
          ['lens', 'Camera lens'],
          ['spread', 'Spreading network'],
          ['sort', 'Sorting bars'],
        ],
      },
    ],
  },
  Education: { name: 'Education', fields: [title, key, org, from, to] },
  Certificate: {
    name: 'Certificates',
    fields: [title, key, org, { id: 'link', label: 'Link', type: 'url' }, { id: 'pdf', label: 'Certificate file', type: 'pdf' }],
  },
  Skill: {
    name: 'Skills',
    fields: [title, key, { id: 'group', label: 'Group', type: 'text', max: 60, required: true, hint: 'Skills with the same group are listed together' }],
  },
};

export const SITE_FIELDS = [
  { id: 'headline', label: 'Name', type: 'text', max: 60, required: true },
  { id: 'about', label: 'About', type: 'area', max: 700 },
  { id: 'looking', label: 'What you do and what you want', type: 'area', max: 400 },
  { id: 'intro', label: 'Projects introduction', type: 'area', max: 300 },
  { id: 'portrait', label: 'Portrait', type: 'image', hint: 'Use a PNG or WebP with the background removed, so you stand in front of your name.' },
  { id: 'resume', label: 'Résumé', type: 'pdf', hint: 'Adds a résumé button to the opening screen.' },
  { id: 'email', label: 'Email', type: 'text', max: 120 },
  { id: 'phone', label: 'Phone', type: 'text', max: 40, hint: 'Leave blank to keep it off the site.' },
  { id: 'place', label: 'Location', type: 'text', max: 80 },
  { id: 'github', label: 'GitHub', type: 'url' },
  { id: 'linkedin', label: 'LinkedIn', type: 'url' },
];
