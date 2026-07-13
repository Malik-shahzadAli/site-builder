
// ========== COMPONENT DEFINITIONS ==========
const COMPONENTS = [
  // Layout
  { type: 'container', name: 'Container', icon: 'fas fa-square', category: 'Layout', isContainer: true },
  { type: 'columns', name: '2 Columns (6+6)', icon: 'fas fa-columns', category: 'Layout' },
  { type: 'row', name: 'Row (12-col grid)', icon: 'fas fa-border-all', category: 'Layout' },
  { type: 'row-3', name: 'Row (4+4+4)', icon: 'fas fa-th-large', category: 'Layout' },
  { type: 'row-4', name: 'Row (3+3+3+3)', icon: 'fas fa-th', category: 'Layout' },
  { type: 'row-sidebar', name: 'Row (3+9)', icon: 'fas fa-columns', category: 'Layout' },
  { type: 'row-content', name: 'Row (8+4)', icon: 'fas fa-columns', category: 'Layout' },
  { type: 'grid', name: 'Custom Grid', icon: 'fas fa-border-all', category: 'Layout' },
  { type: 'grid3', name: '3-Col Grid', icon: 'fas fa-th-large', category: 'Layout' },
  { type: 'grid4', name: '4-Col Grid', icon: 'fas fa-th', category: 'Layout' },
  { type: 'hero', name: 'Hero Section', icon: 'fas fa-star', category: 'Layout' },
  { type: 'nav', name: 'Navigation', icon: 'fas fa-bars', category: 'Layout' },
  { type: 'footer-simple', name: 'Simple Footer', icon: 'fas fa-window-minimize', category: 'Layout' },
  { type: 'footer-columns', name: 'Column Footer', icon: 'fas fa-columns', category: 'Layout' },
  { type: 'footer-cta', name: 'CTA Footer', icon: 'fas fa-bullhorn', category: 'Layout' },
  { type: 'divider', name: 'Divider', icon: 'fas fa-minus', category: 'Layout' },
  { type: 'spacer', name: 'Spacer', icon: 'fas fa-arrows-alt-v', category: 'Layout' },
  // Text
  { type: 'heading', name: 'Heading', icon: 'fas fa-heading', category: 'Text' },
  { type: 'paragraph', name: 'Paragraph', icon: 'fas fa-paragraph', category: 'Text' },
  { type: 'link', name: 'Link', icon: 'fas fa-link', category: 'Text' },
  { type: 'list', name: 'List', icon: 'fas fa-list-ul', category: 'Text' },
  // Media
  { type: 'image', name: 'Image', icon: 'fas fa-image', category: 'Media' },
  { type: 'video', name: 'Video Embed', icon: 'fas fa-video', category: 'Media' },
  { type: 'carousel', name: 'Carousel', icon: 'fas fa-images', category: 'Media' },
  // Forms
  { type: 'button', name: 'Button', icon: 'fas fa-stop', category: 'Forms' },
  { type: 'input', name: 'Input Field', icon: 'fas fa-i-cursor', category: 'Forms' },
  { type: 'textarea', name: 'Text Area', icon: 'fas fa-align-left', category: 'Forms' },
  // Data
  { type: 'table', name: 'Table', icon: 'fas fa-table', category: 'Data' },
  // Advanced
  { type: 'htmlblock', name: 'HTML Block', icon: 'fas fa-code', category: 'Advanced' },
];

// ========== STATE ==========
let canvasComponents = [];
let selectedId = null;
let dragType = null;       // 'new' or 'reorder'
let clipboard = null;      // copied component data
let dragData = null;       // component type (new) or id (reorder)
let idCounter = 0;

// Undo/Redo stacks
const undoStack = [];
const redoStack = [];
const MAX_UNDO = 50;

function pushUndo() {
  undoStack.push(JSON.stringify({ canvasComponents, idCounter }));
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  redoStack.length = 0; // clear redo on new action
  updateUndoRedoUI();
}

function undo() {
  if (undoStack.length === 0) return;
  // Save current state to redo
  redoStack.push(JSON.stringify({ canvasComponents, idCounter }));
  // Restore previous state
  const prev = JSON.parse(undoStack.pop());
  canvasComponents = prev.canvasComponents;
  idCounter = prev.idCounter;
  selectedId = null;
  closeHBEdit();
  renderCanvas();
  renderProperties();
  saveState();
  updateUndoRedoUI();
}

function redo() {
  if (redoStack.length === 0) return;
  // Save current to undo
  undoStack.push(JSON.stringify({ canvasComponents, idCounter }));
  // Restore redo state
  const next = JSON.parse(redoStack.pop());
  canvasComponents = next.canvasComponents;
  idCounter = next.idCounter;
  selectedId = null;
  closeHBEdit();
  renderCanvas();
  renderProperties();
  saveState();
  updateUndoRedoUI();
}

function updateUndoRedoUI() {
  const undoBtn = document.getElementById('undo-btn');
  const redoBtn = document.getElementById('redo-btn');
  if (undoBtn) undoBtn.disabled = undoStack.length === 0;
  if (redoBtn) redoBtn.disabled = redoStack.length === 0;
}

// ========== INIT ==========
function init() {
  renderPalette();
  loadState();
  renderCanvas();
}

// ========== PALETTE ==========
function renderPalette() {
  const list = document.getElementById('palette-list');
  let html = '';
  let lastCat = '';
  COMPONENTS.forEach(c => {
    if (c.category !== lastCat) {
      html += `<div class="palette-group-title">${c.category}</div>`;
      lastCat = c.category;
    }
    html += `<div class="palette-item" draggable="true"
      data-type="${c.type}" data-name="${c.name}" data-category="${c.category}"
      ondragstart="onPaletteDragStart(event, '${c.type}')">
      <i class="${c.icon}"></i> ${c.name}
    </div>`;
  });
  list.innerHTML = html;
}

function filterPalette(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.palette-item').forEach(el => {
    const name = el.dataset.name.toLowerCase();
    const cat = el.dataset.category.toLowerCase();
    el.classList.toggle('hidden', !(name.includes(q) || cat.includes(q)));
  });
  // Show/hide group titles
  document.querySelectorAll('.palette-group-title').forEach(el => {
    const cat = el.textContent.toLowerCase();
    const items = [...document.querySelectorAll(`.palette-item[data-category="${el.textContent}"]`)];
    const anyVisible = items.some(i => !i.classList.contains('hidden'));
    el.style.display = anyVisible ? '' : 'none';
  });
}

// ========== DRAG FROM PALETTE ==========
function onPaletteDragStart(e, type) {
  dragType = 'new';
  dragData = type;
  e.dataTransfer.effectAllowed = 'copy';
  e.dataTransfer.setData('text/plain', type);
}

// ========== DRAG REORDER ==========
function onComponentDragStart(e, id) {
  e.stopPropagation();
  dragType = 'reorder';
  dragData = id;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', id);
  setTimeout(() => {
    const el = document.querySelector(`[data-id="${id}"]`);
    if (el) el.style.opacity = '0.4';
  }, 0);
}

function onComponentDragEnd(e, id) {
  const el = document.querySelector(`[data-id="${id}"]`);
  if (el) el.style.opacity = '1';
  clearDropIndicators();
}

// ========== CANVAS DROP ==========
function onCanvasDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = dragType === 'new' ? 'copy' : 'move';
  showDropIndicator(e);
}

function onCanvasDragLeave(e) {
  if (!e.currentTarget.contains(e.relatedTarget)) {
    clearDropIndicators();
  }
}

function onCanvasDrop(e) {
  e.preventDefault();
  clearDropIndicators();
  pushUndo();

  const canvas = document.getElementById('canvas');
  const dropIndex = getDropIndex(e, canvas);
  const targetContainer = getDropContainer(e);

  if (dragType === 'new') {
    const comp = createComponent(dragData);
    if (targetContainer) {
      targetContainer.children = targetContainer.children || [];
      targetContainer.children.splice(dropIndex, 0, comp);
    } else {
      // Free canvas: drop exactly where the cursor is (like Word/PowerPoint)
      placeAtCursor(comp, e, canvas);
      canvasComponents.push(comp);
    }
  } else if (dragType === 'reorder') {
    const comp = removeComponentById(dragData);
    if (comp) {
      if (targetContainer) {
        targetContainer.children = targetContainer.children || [];
        targetContainer.children.splice(dropIndex, 0, comp);
      } else {
        canvasComponents.splice(dropIndex, 0, comp);
      }
    }
  }

  dragType = null;
  dragData = null;
  renderCanvas();
  saveState();
}

// Place a component at the exact cursor position on the free canvas.
function placeAtCursor(comp, e, canvas) {
  const rect = canvas.getBoundingClientRect();
  // Position relative to the canvas, accounting for any scroll inside it.
  let x = e.clientX - rect.left + canvas.scrollLeft;
  let y = e.clientY - rect.top + canvas.scrollTop;
  // Keep the drop inside the canvas bounds.
  x = Math.max(0, Math.round(x));
  y = Math.max(0, Math.round(y));
  comp.styles = comp.styles || {};
  comp.styles.position = 'absolute';
  comp.styles.left = x + 'px';
  comp.styles.top = y + 'px';
}

function showDropIndicator(e) {
  clearDropIndicators();
  // Free canvas: the insertion line only makes sense when dropping INTO a
  // container (where child order matters). On the open canvas, elements land
  // at the cursor, so never show the horizontal line there.
  const container = getDropContainerEl(e);
  if (!container) return;

  const targetChildren = [...container.querySelectorAll(':scope > .canvas-component')];
  const targetEl = container;

  let inserted = false;
  for (const child of targetChildren) {
    const rect = child.getBoundingClientRect();
    if (e.clientY < rect.top + rect.height / 2) {
      const indicator = createDropIndicator();
      targetEl.insertBefore(indicator, child);
      inserted = true;
      break;
    }
  }
  if (!inserted) {
    const indicator = createDropIndicator();
    targetEl.appendChild(indicator);
  }
}

function createDropIndicator() {
  const el = document.createElement('div');
  el.className = 'drop-indicator';
  return el;
}

function clearDropIndicators() {
  document.querySelectorAll('.drop-indicator').forEach(el => el.remove());
  document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
}

function getDropIndex(e, parentEl) {
  const container = getDropContainerEl(e);
  const target = container || parentEl;
  const children = [...target.querySelectorAll(':scope > .canvas-component')];
  for (let i = 0; i < children.length; i++) {
    const rect = children[i].getBoundingClientRect();
    if (e.clientY < rect.top + rect.height / 2) return i;
  }
  return children.length;
}

function getDropContainer(e) {
  const el = getDropContainerEl(e);
  if (!el) return null;
  const id = el.closest('.canvas-component')?.dataset.id;
  return id ? findComponentById(id) : null;
}

function getDropContainerEl(e) {
  const target = document.elementFromPoint(e.clientX, e.clientY);
  if (!target) return null;
  const container = target.closest('.comp-container');
  if (container && container.closest('.canvas')) return container;
  return null;
}

// ========== COMPONENT CREATION ==========
function createComponent(type) {
  const id = `comp_${++idCounter}`;
  const defaults = {
    heading: { tag: 'h1', text: 'Heading Text', styles: {} },
    paragraph: { text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.', styles: {} },
    button: { text: 'Click Me', styles: {} },
    image: { src: 'https://placehold.co/600x300/7c3aed/white?text=Image', alt: 'Image', styles: {} },
    input: { label: '', placeholder: 'Enter text...', inputType: 'text', styles: { width: '240px' } },
    textarea: { label: '', placeholder: 'Enter your message...', styles: { width: '300px', height: '90px' } },
    divider: { styles: {} },
    container: { children: [], styles: {} },
    link: { text: 'Click this link', href: '#', styles: {} },
    list: { items: ['Item one', 'Item two', 'Item three'], styles: {} },
    table: { rows: [['Header 1','Header 2','Header 3'],['Cell 1','Cell 2','Cell 3'],['Cell 4','Cell 5','Cell 6']], styles: {} },
    video: { src: 'https://www.youtube.com/embed/dQw4w9WgXcQ', styles: {} },
    spacer: { height: '40', styles: {} },
    nav: { links: ['Home', 'About', 'Services', 'Contact'], styles: {} },
    hero: { title: 'Welcome to My Website', subtitle: 'Build something amazing today', buttonText: 'Get Started', styles: {} },
    'footer-simple': {
      links: ['Home', 'About', 'Services', 'Blog', 'Contact'],
      socials: ['fab fa-facebook', 'fab fa-twitter', 'fab fa-instagram', 'fab fa-linkedin', 'fab fa-github'],
      copyright: '2026 Your Company. All rights reserved.',
      styles: {}
    },
    'footer-columns': {
      brandName: 'YourBrand',
      brandDesc: 'Making the world a better place through quality products and innovation.',
      col1Title: 'Product',
      col1Links: ['Features', 'Pricing', 'Integrations', 'Changelog'],
      col2Title: 'Company',
      col2Links: ['About', 'Blog', 'Careers', 'Press'],
      col3Title: 'Support',
      col3Links: ['Help Center', 'Documentation', 'Contact Us', 'Status'],
      copyright: '2026 YourBrand. All rights reserved.',
      styles: {}
    },
    'footer-cta': {
      heading: 'Ready to get started?',
      subtext: 'Join thousands of users and start building today. No credit card required.',
      buttonText: 'Subscribe',
      placeholder: 'Enter your email',
      bottomLinks: ['Privacy Policy', 'Terms of Service', 'Cookie Policy'],
      copyright: '2026 Your Company',
      styles: {}
    },
    row: { colSpans: [6, 6], gap: '0', children: [[], []], styles: {} },
    'row-3': { colSpans: [4, 4, 4], gap: '0', children: [[], [], []], styles: {} },
    'row-4': { colSpans: [3, 3, 3, 3], gap: '0', children: [[], [], [], []], styles: {} },
    'row-sidebar': { colSpans: [3, 9], gap: '0', children: [[], []], styles: {} },
    'row-content': { colSpans: [8, 4], gap: '0', children: [[], []], styles: {} },
    grid3: { cols: 3, rows: 1, gap: '0', children: [[], [], []], styles: {} },
    grid4: { cols: 4, rows: 1, gap: '0', children: [[], [], [], []], styles: {} },
    grid: { cols: 3, rows: 2, gap: '0', children: [[], [], [], [], [], []], styles: {} },
    htmlblock: { label: 'Custom Section', html: '<div style="padding:40px;text-align:center;background:#f9fafb;border-radius:8px;"><h2 style="font-size:24px;color:#1a1a2e;margin-bottom:8px;">Custom HTML Block</h2><p style="font-size:16px;color:#6b7280;">Edit the HTML in the properties panel to customize this section.</p></div>', styles: {} },
    carousel: {
      slides: [
        'https://placehold.co/800x400/7c3aed/white?text=Slide+1',
        'https://placehold.co/800x400/2563eb/white?text=Slide+2',
        'https://placehold.co/800x400/10b981/white?text=Slide+3',
        'https://placehold.co/800x400/f59e0b/white?text=Slide+4',
        'https://placehold.co/800x400/ef4444/white?text=Slide+5',
      ],
      slidesPerView: '1',
      slideGap: '0',
      slideHeight: '300',
      autoplay: true,
      interval: '3000',
      pauseOnHover: true,
      loop: true,
      showArrows: true,
      showDots: true,
      effect: 'slide',
      styles: {}
    },
    columns: { children: [[], []], styles: {} },
  };
  return { id, type, ...defaults[type] };
}

// ========== AUTO LAYOUT ==========
// When dropping on the main canvas, auto-generate a complete styled section
function createAutoLayout(type) {
  // Layout types drop as-is — they ARE layouts
  const layoutTypes = ['container','row','row-3','row-4','row-sidebar','row-content','grid','grid3','grid4','columns','hero','nav','footer-simple','footer-columns','footer-cta','carousel','htmlblock','divider','spacer'];
  if (layoutTypes.includes(type)) {
    return createComponent(type);
  }

  // For content components — generate a full htmlblock section with complete inline CSS
  const id = `comp_${++idCounter}`;
  const templates = {

    heading: {
      label: 'Heading Section',
      html: `<div style="padding:50px 20px;text-align:center;background:#ffffff;">
  <h1 style="font-size:36px;font-weight:700;color:#1a1a2e;margin:0 0 12px 0;">Section Heading</h1>
  <p style="font-size:18px;color:#6b7280;max-width:600px;margin:0 auto;line-height:1.6;">Add a description for this section. Click any text to edit it directly.</p>
</div>`
    },

    paragraph: {
      label: 'Text Section',
      html: `<div style="padding:40px;max-width:800px;margin:0 auto;background:#ffffff;">
  <p style="font-size:16px;line-height:1.8;color:#374151;margin:0;">Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.</p>
</div>`
    },

    button: {
      label: 'CTA Section',
      html: `<div style="padding:60px 20px;text-align:center;background:linear-gradient(135deg,#f8fafc,#eef2ff);">
  <h2 style="font-size:30px;font-weight:700;color:#1a1a2e;margin:0 0 10px 0;">Ready to get started?</h2>
  <p style="font-size:17px;color:#6b7280;margin:0 0 24px 0;">Join thousands of happy users today. No credit card required.</p>
  <button style="padding:14px 40px;background:#7c3aed;color:#ffffff;border:none;border-radius:8px;font-size:16px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(124,58,237,0.3);">Get Started Free</button>
  <p style="font-size:13px;color:#9ca3af;margin:12px 0 0 0;">Free 14-day trial • No setup fees</p>
</div>`
    },

    image: {
      label: 'Image Section',
      html: `<div style="padding:40px 20px;background:#ffffff;">
  <div style="max-width:900px;margin:0 auto;">
    <img src="https://placehold.co/900x450/e2e8f0/475569?text=Featured+Image" style="width:100%;height:auto;border-radius:12px;display:block;box-shadow:0 4px 20px rgba(0,0,0,0.08);" />
    <p style="text-align:center;font-size:14px;color:#9ca3af;margin:12px 0 0 0;">Image caption goes here</p>
  </div>
</div>`
    },

    input: {
      label: 'Contact Form',
      html: `<div style="padding:50px 20px;background:#f8fafc;">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;padding:36px;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
    <h3 style="font-size:24px;font-weight:700;color:#1a1a2e;margin:0 0 4px 0;text-align:center;">Contact Us</h3>
    <p style="font-size:14px;color:#9ca3af;margin:0 0 24px 0;text-align:center;">Fill out the form and we'll get back to you</p>
    <div style="margin-bottom:16px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Full Name</label>
      <input type="text" placeholder="Enter your name" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
    </div>
    <div style="margin-bottom:16px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Email Address</label>
      <input type="email" placeholder="you@example.com" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
    </div>
    <div style="margin-bottom:16px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Phone Number</label>
      <input type="tel" placeholder="+1 (555) 000-0000" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
    </div>
    <div style="margin-bottom:20px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Message</label>
      <textarea placeholder="Type your message..." style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;min-height:100px;box-sizing:border-box;outline:none;resize:vertical;font-family:inherit;"></textarea>
    </div>
    <button style="width:100%;padding:14px;background:#7c3aed;color:#ffffff;border:none;border-radius:8px;font-size:16px;font-weight:600;cursor:pointer;">Send Message</button>
  </div>
</div>`
    },

    textarea: {
      label: 'Message Form',
      html: `<div style="padding:50px 20px;background:#f8fafc;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;padding:36px;border-radius:16px;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
    <h3 style="font-size:24px;font-weight:700;color:#1a1a2e;margin:0 0 4px 0;text-align:center;">Send us a Message</h3>
    <p style="font-size:14px;color:#9ca3af;margin:0 0 24px 0;text-align:center;">We'd love to hear from you</p>
    <div style="display:flex;gap:12px;margin-bottom:16px;">
      <div style="flex:1;">
        <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">First Name</label>
        <input type="text" placeholder="John" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
      </div>
      <div style="flex:1;">
        <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Last Name</label>
        <input type="text" placeholder="Doe" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
      </div>
    </div>
    <div style="margin-bottom:16px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Email</label>
      <input type="email" placeholder="john@example.com" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
    </div>
    <div style="margin-bottom:16px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Subject</label>
      <input type="text" placeholder="How can we help?" style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;box-sizing:border-box;outline:none;" />
    </div>
    <div style="margin-bottom:20px;">
      <label style="display:block;font-size:14px;font-weight:500;color:#374151;margin-bottom:6px;">Message</label>
      <textarea placeholder="Type your message here..." style="width:100%;padding:12px 16px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;min-height:120px;box-sizing:border-box;outline:none;resize:vertical;font-family:inherit;"></textarea>
    </div>
    <button style="width:100%;padding:14px;background:#2563eb;color:#ffffff;border:none;border-radius:8px;font-size:16px;font-weight:600;cursor:pointer;">Send Message</button>
  </div>
</div>`
    },

    link: {
      label: 'Links Section',
      html: `<div style="padding:30px 20px;background:#ffffff;display:flex;justify-content:center;gap:32px;flex-wrap:wrap;">
  <a href="#" style="color:#7c3aed;font-size:16px;text-decoration:none;font-weight:500;">Home</a>
  <a href="#" style="color:#7c3aed;font-size:16px;text-decoration:none;font-weight:500;">About</a>
  <a href="#" style="color:#7c3aed;font-size:16px;text-decoration:none;font-weight:500;">Services</a>
  <a href="#" style="color:#7c3aed;font-size:16px;text-decoration:none;font-weight:500;">Portfolio</a>
  <a href="#" style="color:#7c3aed;font-size:16px;text-decoration:none;font-weight:500;">Contact</a>
</div>`
    },

    list: {
      label: 'Features List',
      html: `<div style="padding:50px 20px;background:#ffffff;">
  <div style="max-width:700px;margin:0 auto;">
    <h2 style="font-size:28px;font-weight:700;color:#1a1a2e;margin:0 0 8px 0;text-align:center;">Why Choose Us</h2>
    <p style="font-size:16px;color:#6b7280;margin:0 0 32px 0;text-align:center;">Everything you need to succeed</p>
    <div style="display:flex;flex-direction:column;gap:16px;">
      <div style="display:flex;align-items:flex-start;gap:16px;padding:16px;background:#f8fafc;border-radius:10px;">
        <div style="width:40px;height:40px;background:#7c3aed;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fas fa-check" style="color:white;font-size:16px;"></i></div>
        <div><h4 style="font-size:16px;font-weight:600;color:#1a1a2e;margin:0 0 4px 0;">Fast & Reliable</h4><p style="font-size:14px;color:#6b7280;margin:0;line-height:1.5;">Lightning-fast performance with 99.9% uptime guarantee.</p></div>
      </div>
      <div style="display:flex;align-items:flex-start;gap:16px;padding:16px;background:#f8fafc;border-radius:10px;">
        <div style="width:40px;height:40px;background:#2563eb;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fas fa-shield-alt" style="color:white;font-size:16px;"></i></div>
        <div><h4 style="font-size:16px;font-weight:600;color:#1a1a2e;margin:0 0 4px 0;">Secure by Default</h4><p style="font-size:14px;color:#6b7280;margin:0;line-height:1.5;">Enterprise-grade security with end-to-end encryption.</p></div>
      </div>
      <div style="display:flex;align-items:flex-start;gap:16px;padding:16px;background:#f8fafc;border-radius:10px;">
        <div style="width:40px;height:40px;background:#10b981;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0;"><i class="fas fa-headset" style="color:white;font-size:16px;"></i></div>
        <div><h4 style="font-size:16px;font-weight:600;color:#1a1a2e;margin:0 0 4px 0;">24/7 Support</h4><p style="font-size:14px;color:#6b7280;margin:0;line-height:1.5;">Round-the-clock support from our expert team.</p></div>
      </div>
    </div>
  </div>
</div>`
    },

    table: {
      label: 'Pricing Table',
      html: `<div style="padding:50px 20px;background:#f8fafc;">
  <h2 style="font-size:28px;font-weight:700;color:#1a1a2e;margin:0 0 8px 0;text-align:center;">Pricing Plans</h2>
  <p style="font-size:16px;color:#6b7280;margin:0 0 32px 0;text-align:center;">Choose the plan that's right for you</p>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;max-width:900px;margin:0 auto;">
    <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:28px;text-align:center;">
      <h3 style="font-size:18px;font-weight:600;color:#6b7280;margin:0 0 8px 0;">Starter</h3>
      <div style="font-size:40px;font-weight:700;color:#1a1a2e;margin:0 0 4px 0;">$9<span style="font-size:16px;font-weight:400;color:#9ca3af;">/mo</span></div>
      <p style="font-size:14px;color:#9ca3af;margin:0 0 20px 0;">For individuals</p>
      <div style="text-align:left;margin-bottom:20px;font-size:14px;color:#374151;line-height:2.2;">✓ 5 Projects<br/>✓ 10GB Storage<br/>✓ Email Support<br/>✗ Custom Domain</div>
      <button style="width:100%;padding:12px;background:#ffffff;color:#7c3aed;border:2px solid #7c3aed;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">Choose Plan</button>
    </div>
    <div style="background:#7c3aed;border-radius:12px;padding:28px;text-align:center;color:white;transform:scale(1.05);box-shadow:0 8px 30px rgba(124,58,237,0.3);">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:1px;margin:0 0 8px 0;opacity:0.8;">Most Popular</div>
      <h3 style="font-size:18px;font-weight:600;margin:0 0 8px 0;">Professional</h3>
      <div style="font-size:40px;font-weight:700;margin:0 0 4px 0;">$29<span style="font-size:16px;font-weight:400;opacity:0.7;">/mo</span></div>
      <p style="font-size:14px;opacity:0.7;margin:0 0 20px 0;">For teams</p>
      <div style="text-align:left;margin-bottom:20px;font-size:14px;line-height:2.2;opacity:0.9;">✓ 50 Projects<br/>✓ 100GB Storage<br/>✓ Priority Support<br/>✓ Custom Domain</div>
      <button style="width:100%;padding:12px;background:#ffffff;color:#7c3aed;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">Choose Plan</button>
    </div>
    <div style="background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:28px;text-align:center;">
      <h3 style="font-size:18px;font-weight:600;color:#6b7280;margin:0 0 8px 0;">Enterprise</h3>
      <div style="font-size:40px;font-weight:700;color:#1a1a2e;margin:0 0 4px 0;">$99<span style="font-size:16px;font-weight:400;color:#9ca3af;">/mo</span></div>
      <p style="font-size:14px;color:#9ca3af;margin:0 0 20px 0;">For organizations</p>
      <div style="text-align:left;margin-bottom:20px;font-size:14px;color:#374151;line-height:2.2;">✓ Unlimited Projects<br/>✓ 1TB Storage<br/>✓ 24/7 Support<br/>✓ Custom Domain</div>
      <button style="width:100%;padding:12px;background:#ffffff;color:#7c3aed;border:2px solid #7c3aed;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">Choose Plan</button>
    </div>
  </div>
</div>`
    },

    video: {
      label: 'Video Section',
      html: `<div style="padding:60px 20px;background:#0f0f1a;text-align:center;">
  <h2 style="font-size:28px;font-weight:700;color:#ffffff;margin:0 0 8px 0;">See It In Action</h2>
  <p style="font-size:16px;color:#9ca3af;margin:0 0 28px 0;">Watch our quick demo video</p>
  <div style="max-width:750px;margin:0 auto;border-radius:12px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.4);">
    <iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" style="width:100%;height:420px;border:none;display:block;"></iframe>
  </div>
</div>`
    }
  };

  const template = templates[type];
  if (template) {
    return { id, type: 'htmlblock', label: template.label, html: template.html, styles: {} };
  }

  // Fallback — bare component
  return createComponent(type);
}

// ========== COMPONENT HELPERS ==========
function findComponentById(id, list) {
  list = list || canvasComponents;
  for (const comp of list) {
    if (comp.id === id) return comp;
    if (comp.children) {
      if (Array.isArray(comp.children[0])) {
        for (const col of comp.children) {
          const found = findComponentById(id, col);
          if (found) return found;
        }
      } else {
        const found = findComponentById(id, comp.children);
        if (found) return found;
      }
    }
  }
  return null;
}

function removeComponentById(id, list) {
  list = list || canvasComponents;
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) return list.splice(i, 1)[0];
    if (list[i].children) {
      if (Array.isArray(list[i].children[0])) {
        for (const col of list[i].children) {
          const found = removeComponentById(id, col);
          if (found) return found;
        }
      } else {
        const found = removeComponentById(id, list[i].children);
        if (found) return found;
      }
    }
  }
  return null;
}

function duplicateComponent(id) {
  pushUndo();
  const comp = findComponentById(id);
  if (!comp) return;
  const clone = JSON.parse(JSON.stringify(comp));
  assignNewIds(clone);

  // Find the parent list and insert after
  const inserted = insertAfter(id, clone, canvasComponents);
  if (inserted) { renderCanvas(); saveState(); }
}

function assignNewIds(comp) {
  comp.id = `comp_${++idCounter}`;
  if (comp.children) {
    if (Array.isArray(comp.children[0])) {
      comp.children.forEach(col => col.forEach(c => assignNewIds(c)));
    } else {
      comp.children.forEach(c => assignNewIds(c));
    }
  }
}

function insertAfter(id, newComp, list) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) { list.splice(i + 1, 0, newComp); return true; }
    if (list[i].children) {
      if (Array.isArray(list[i].children[0])) {
        for (const col of list[i].children) {
          if (insertAfter(id, newComp, col)) return true;
        }
      } else {
        if (insertAfter(id, newComp, list[i].children)) return true;
      }
    }
  }
  return false;
}

function deleteComponent(id) {
  pushUndo();
  removeComponentById(id);
  if (selectedId === id) { selectedId = null; renderProperties(); }
  renderCanvas();
  saveState();
}

function copyComponent(id) {
  const comp = findComponentById(id || selectedId);
  if (!comp) return;
  clipboard = JSON.parse(JSON.stringify(comp));
  showToast('Copied! Click where you want to paste, then press Ctrl+V');
  updatePasteUI();
}

function cutComponent(id) {
  const comp = findComponentById(id || selectedId);
  if (!comp) return;
  clipboard = JSON.parse(JSON.stringify(comp));
  pushUndo();
  removeComponentById(comp.id);
  if (selectedId === comp.id) { selectedId = null; renderProperties(); }
  renderCanvas();
  saveState();
  showToast('Cut! Click where you want to paste, then press Ctrl+V');
  updatePasteUI();
}

function pasteComponent() {
  if (!clipboard) return;
  pushUndo();
  const clone = JSON.parse(JSON.stringify(clipboard));
  assignNewIds(clone);

  // If a component is selected, paste after it
  if (selectedId) {
    const inserted = insertAfter(selectedId, clone, canvasComponents);
    if (!inserted) canvasComponents.push(clone);
  } else {
    // Paste at end of canvas
    canvasComponents.push(clone);
  }

  selectedId = clone.id;
  renderCanvas();
  renderProperties();
  saveState();
  showToast('Pasted!');
}

function pasteComponentInto(containerId) {
  if (!clipboard) return;
  const container = findComponentById(containerId);
  if (!container) return;
  pushUndo();
  const clone = JSON.parse(JSON.stringify(clipboard));
  assignNewIds(clone);

  if (container.children && Array.isArray(container.children[0])) {
    // Grid/columns/row — paste into first cell
    container.children[0].push(clone);
  } else if (container.children) {
    container.children.push(clone);
  }

  selectedId = clone.id;
  renderCanvas();
  renderProperties();
  saveState();
  showToast('Pasted inside container!');
}

function updatePasteUI() {
  const pasteBtn = document.getElementById('paste-btn');
  if (pasteBtn) pasteBtn.disabled = !clipboard;
}

function showToast(msg) {
  let toast = document.getElementById('builder-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'builder-toast';
    toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#1e1e2e;color:#e0e0e0;padding:10px 24px;border-radius:8px;font-size:0.85rem;z-index:9999;border:1px solid #7c3aed;box-shadow:0 4px 16px rgba(0,0,0,0.4);transition:opacity 0.3s;pointer-events:none;';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 2500);
}

function moveComponent(id, dir) {
  pushUndo();
  moveInList(id, dir, canvasComponents);
  renderCanvas();
  saveState();
}

function moveInList(id, dir, list) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      const target = i + dir;
      if (target < 0 || target >= list.length) return;
      [list[i], list[target]] = [list[target], list[i]];
      return true;
    }
    if (list[i].children) {
      if (Array.isArray(list[i].children[0])) {
        for (const col of list[i].children) {
          if (moveInList(id, dir, col)) return true;
        }
      } else {
        if (moveInList(id, dir, list[i].children)) return true;
      }
    }
  }
}

// ========== RENDER CANVAS ==========
function renderCanvas() {
  const canvas = document.getElementById('canvas');
  const empty = document.getElementById('canvas-empty');

  if (canvasComponents.length === 0) {
    empty.classList.remove('hidden');
    // Remove all components but keep empty
    [...canvas.children].forEach(ch => { if (ch !== empty) ch.remove(); });
  } else {
    empty.classList.add('hidden');
    const fragment = document.createDocumentFragment();
    canvasComponents.forEach(comp => fragment.appendChild(renderComponent(comp)));
    // Clear and re-add
    [...canvas.children].forEach(ch => { if (ch !== empty) ch.remove(); });
    canvas.appendChild(fragment);
  }

  document.getElementById('comp-count').textContent = `${countComponents(canvasComponents)} components`;
}

function countComponents(list) {
  let c = 0;
  list.forEach(comp => {
    c++;
    if (comp.children) {
      if (Array.isArray(comp.children[0])) {
        comp.children.forEach(col => { c += countComponents(col); });
      } else if (Array.isArray(comp.children)) {
        c += countComponents(comp.children);
      }
    }
  });
  return c;
}

function renderComponent(comp) {
  const wrapper = document.createElement('div');
  const isContainerType = ['container','row','row-3','row-4','row-sidebar','row-content','columns'].includes(comp.type);
  wrapper.className = `canvas-component${comp.id === selectedId ? ' selected' : ''}${isContainerType ? ' comp-wrapper-container' : ''}`;
  wrapper.dataset.id = comp.id;
  wrapper.draggable = true;
  wrapper.onclick = (e) => { e.stopPropagation(); selectComponent(comp.id); };
  wrapper.ondragstart = (e) => onComponentDragStart(e, comp.id);
  wrapper.ondragend = (e) => onComponentDragEnd(e, comp.id);

  // Apply size and position styles on wrapper
  const ws = comp.styles || {};
  if (ws.width) { wrapper.style.width = ws.width; wrapper.style.maxWidth = ws.width; }
  if (ws.height) wrapper.style.height = ws.height;

  // Free position mode
  if (ws.position === 'absolute') {
    wrapper.style.position = 'absolute';
    if (ws.top) wrapper.style.top = ws.top;
    if (ws.left) wrapper.style.left = ws.left;
    if (ws.right) wrapper.style.right = ws.right;
    if (ws.bottom) wrapper.style.bottom = ws.bottom;
    if (ws.zIndex) wrapper.style.zIndex = ws.zIndex;
    wrapper.draggable = false; // disable reorder drag for free-positioned
    wrapper.classList.add('free-position');
    wrapper.style.cursor = 'move';
    // Word-like: grab anywhere on the element body to move it.
    wrapper.addEventListener('mousedown', (e) => {
      // Ignore drags that start on resize handles, controls, or editable fields.
      if (e.target.closest('.resize-handle-r,.resize-handle-b,.resize-handle-br,.component-controls,.move-handle,input,textarea,select,a,button')) return;
      if (e.button !== 0) return;
      startFreeMove(e, comp.id);
    });
  }

  const label = document.createElement('div');
  label.className = 'component-label';
  const def = COMPONENTS.find(c => c.type === comp.type);
  label.textContent = def ? def.name : comp.type;
  wrapper.appendChild(label);

  const controls = document.createElement('div');
  controls.className = 'component-controls';
  controls.innerHTML = `
    <button class="ctrl-btn" title="Move Up" onclick="event.stopPropagation();moveComponent('${comp.id}',-1)"><i class="fas fa-arrow-up"></i></button>
    <button class="ctrl-btn" title="Move Down" onclick="event.stopPropagation();moveComponent('${comp.id}',1)"><i class="fas fa-arrow-down"></i></button>
    <button class="ctrl-btn" title="Copy (Ctrl+C)" onclick="event.stopPropagation();copyComponent('${comp.id}')" style="color:#60a5fa;"><i class="fas fa-copy"></i></button>
    <button class="ctrl-btn" title="Cut (Ctrl+X)" onclick="event.stopPropagation();cutComponent('${comp.id}')" style="color:#f59e0b;"><i class="fas fa-cut"></i></button>
    <button class="ctrl-btn duplicate" title="Duplicate" onclick="event.stopPropagation();duplicateComponent('${comp.id}')"><i class="fas fa-clone"></i></button>
    <button class="ctrl-btn delete" title="Delete" onclick="event.stopPropagation();deleteComponent('${comp.id}')"><i class="fas fa-trash"></i></button>
  `;
  wrapper.appendChild(controls);

  // Resize handles
  const resizeR = document.createElement('div');
  resizeR.className = 'resize-handle-r';
  resizeR.onmousedown = (e) => { e.stopPropagation(); startResize(e, comp.id, 'r'); };
  wrapper.appendChild(resizeR);

  const resizeB = document.createElement('div');
  resizeB.className = 'resize-handle-b';
  resizeB.onmousedown = (e) => { e.stopPropagation(); startResize(e, comp.id, 'b'); };
  wrapper.appendChild(resizeB);

  const resizeBR = document.createElement('div');
  resizeBR.className = 'resize-handle-br';
  resizeBR.onmousedown = (e) => { e.stopPropagation(); startResize(e, comp.id, 'br'); };
  wrapper.appendChild(resizeBR);

  // Move handle for free-positioned components
  if (ws.position === 'absolute') {
    const moveHandle = document.createElement('div');
    moveHandle.className = 'move-handle';
    moveHandle.title = 'Drag to move';
    moveHandle.innerHTML = '<i class="fas fa-arrows-alt"></i>';
    moveHandle.onmousedown = (e) => { e.stopPropagation(); startFreeMove(e, comp.id); };
    wrapper.appendChild(moveHandle);
  }

  const content = document.createElement('div');
  const s = comp.styles || {};
  // Position lives on the wrapper — never on the content, or it detaches
  // from flow and the wrapper collapses to zero size.
  const styleStr = buildInlineStyle(s, false);
  content.setAttribute('style', styleStr);

  switch (comp.type) {
    case 'heading':
      content.className = 'comp-heading';
      content.innerHTML = `<${comp.tag || 'h1'} style="${styleStr}">${comp.text}</${comp.tag || 'h1'}>`;
      break;
    case 'paragraph':
      content.className = 'comp-paragraph';
      content.innerHTML = `<p style="${styleStr}">${comp.text}</p>`;
      break;
    case 'button':
      content.className = 'comp-button';
      content.innerHTML = `<button style="${buildButtonStyle(s)}">${comp.text}</button>`;
      break;
    case 'image':
      content.className = 'comp-image';
      content.innerHTML = `<img src="${comp.src}" alt="${comp.alt}" style="${styleStr}" />`;
      break;
    case 'input':
      content.className = 'comp-input';
      content.innerHTML = `${comp.label ? `<label style="display:block;margin-bottom:4px;font-size:14px;font-weight:500;color:#333;">${comp.label}</label>` : ''}<input type="${comp.inputType || 'text'}" placeholder="${comp.placeholder}" style="${styleStr}" />`;
      break;
    case 'textarea':
      content.className = 'comp-textarea';
      content.innerHTML = `${comp.label ? `<label style="display:block;margin-bottom:4px;font-size:14px;font-weight:500;color:#333;">${comp.label}</label>` : ''}<textarea placeholder="${comp.placeholder}" style="${styleStr}"></textarea>`;
      break;
    case 'divider':
      content.className = 'comp-divider';
      content.innerHTML = `<hr style="${styleStr}" />`;
      break;
    case 'container':
      content.className = 'comp-container';
      content.ondragover = (e) => { e.preventDefault(); e.stopPropagation(); content.classList.add('drag-over'); showDropIndicator(e); };
      content.ondragleave = (e) => { content.classList.remove('drag-over'); };
      content.ondrop = (e) => { e.stopPropagation(); content.classList.remove('drag-over'); onContainerDrop(e, comp); };
      if (comp.children && comp.children.length > 0) {
        comp.children.forEach(ch => content.appendChild(renderComponent(ch)));
      } else {
        content.classList.add('container-empty');
        content.innerHTML = '<p style="color:#aaa;text-align:center;font-size:13px;pointer-events:none;">Drop components here</p>';
      }
      break;
    case 'link':
      content.className = 'comp-link';
      content.innerHTML = `<a href="${comp.href}" style="${styleStr}">${comp.text}</a>`;
      break;
    case 'list':
      content.className = 'comp-list';
      content.innerHTML = `<ul style="${styleStr}">${(comp.items||[]).map(i => `<li>${i}</li>`).join('')}</ul>`;
      break;
    case 'table':
      content.className = 'comp-table';
      let thtml = `<table style="${styleStr}">`;
      (comp.rows || []).forEach((row, ri) => {
        const tag = ri === 0 ? 'th' : 'td';
        thtml += '<tr>' + row.map(c => `<${tag}>${c}</${tag}>`).join('') + '</tr>';
      });
      content.innerHTML = thtml + '</table>';
      break;
    case 'video':
      content.className = 'comp-video';
      content.innerHTML = `<iframe src="${comp.src}" allowfullscreen style="${styleStr}"></iframe>`;
      break;
    case 'spacer':
      content.className = 'comp-spacer';
      content.innerHTML = `<div class="spacer-inner" style="height:${comp.height||40}px;"></div>`;
      break;
    case 'nav':
      content.className = 'comp-nav';
      content.setAttribute('style', styleStr);
      content.innerHTML = (comp.links||[]).map(l => `<a href="#">${l}</a>`).join('');
      break;
    case 'hero':
      content.className = 'comp-hero';
      content.setAttribute('style', styleStr || 'padding:60px 40px;text-align:center;background:linear-gradient(135deg,#7c3aed,#2563eb);color:white;');
      content.innerHTML = `<h1>${comp.title}</h1><p>${comp.subtitle}</p><button>${comp.buttonText}</button>`;
      break;
    case 'footer-simple':
      content.className = 'comp-footer-simple';
      content.innerHTML = `
        <div class="footer-links">${(comp.links||[]).map(l => `<a href="#">${l}</a>`).join('')}</div>
        <div class="footer-social">${(comp.socials||[]).map(ic => `<a href="#"><i class="${ic}"></i></a>`).join('')}</div>
        <div class="footer-copy">&copy; ${comp.copyright}</div>`;
      break;
    case 'footer-columns':
      content.className = 'comp-footer-columns';
      content.innerHTML = `
        <div class="footer-brand">
          <h3>${comp.brandName}</h3>
          <p>${comp.brandDesc}</p>
        </div>
        <div class="footer-col">
          <h4>${comp.col1Title}</h4>
          <ul>${(comp.col1Links||[]).map(l => `<li><a href="#">${l}</a></li>`).join('')}</ul>
        </div>
        <div class="footer-col">
          <h4>${comp.col2Title}</h4>
          <ul>${(comp.col2Links||[]).map(l => `<li><a href="#">${l}</a></li>`).join('')}</ul>
        </div>
        <div class="footer-col">
          <h4>${comp.col3Title}</h4>
          <ul>${(comp.col3Links||[]).map(l => `<li><a href="#">${l}</a></li>`).join('')}</ul>
        </div>
        <div class="footer-bottom">&copy; ${comp.copyright}</div>`;
      break;
    case 'footer-cta':
      content.className = 'comp-footer-cta';
      content.innerHTML = `
        <h2>${comp.heading}</h2>
        <p>${comp.subtext}</p>
        <div class="cta-input-row">
          <input type="email" placeholder="${comp.placeholder}" />
          <button>${comp.buttonText}</button>
        </div>
        <div class="footer-bottom-links">${(comp.bottomLinks||[]).map(l => `<a href="#">${l}</a>`).join('')}</div>
        <div class="footer-copy" style="margin-top:16px;font-size:13px;color:#6b7280;">&copy; ${comp.copyright}</div>`;
      break;
    case 'htmlblock':
      content.className = 'comp-htmlblock';
      content.innerHTML = comp.html || '<p style="color:#999;text-align:center;padding:20px;">Empty HTML Block</p>';
      // Make inner elements clickable for editing
      setupHtmlBlockEditing(content, comp);
      break;
    case 'carousel': {
      content.className = 'comp-carousel';
      const slides = comp.slides || [];
      const cid = comp.id;
      const perView = parseInt(comp.slidesPerView) || 1;
      const gap = parseInt(comp.slideGap) || 0;
      const height = comp.slideHeight || '300';
      const effect = comp.effect || 'slide';
      const showArrows = comp.showArrows !== false;
      const showDots = comp.showDots !== false;

      const slideWidthPercent = (100 / perView);
      let slidesHtml = slides.map((src, i) =>
        `<div class="carousel-slide" style="min-width:calc(${slideWidthPercent}% - ${gap * (perView - 1) / perView}px);flex-shrink:0;padding:0 ${gap/2}px;">` +
        `<img src="${src}" alt="Slide ${i+1}" style="width:100%;height:${height}px;object-fit:cover;border-radius:8px;display:block;" /></div>`
      ).join('');

      content.setAttribute('data-effect', effect);
      if (effect === 'fade') content.classList.add('carousel-fade');

      content.innerHTML = `
        ${showArrows ? `<button class="carousel-btn prev" onclick="event.stopPropagation();moveCarousel('${cid}',-1)"><i class="fas fa-chevron-left"></i></button>` : ''}
        <div class="carousel-track" id="track_${cid}" style="display:flex;transition:transform 0.5s ease;margin:0 -${gap/2}px;">${slidesHtml}</div>
        ${showArrows ? `<button class="carousel-btn next" onclick="event.stopPropagation();moveCarousel('${cid}',1)"><i class="fas fa-chevron-right"></i></button>` : ''}
        ${showDots ? `<div class="carousel-dots" id="dots_${cid}">${slides.map((_, i) => `<button class="carousel-dot${i===0?' active':''}" onclick="event.stopPropagation();goToSlide('${cid}',${i})"></button>`).join('')}</div>` : ''}`;

      setTimeout(() => initCarousel(cid, comp), 50);
      break;
    }
    case 'row': case 'row-3': case 'row-4': case 'row-sidebar': case 'row-content': {
      content.className = 'comp-row';
      const colSpans = comp.colSpans || [6, 6];
      const rowGap = parseInt(comp.gap) || 0;
      content.style.display = 'flex';
      content.style.flexWrap = 'wrap';
      content.style.gap = rowGap + 'px';

      // Ensure children array matches colSpans count
      comp.children = comp.children || [];
      while (comp.children.length < colSpans.length) comp.children.push([]);

      colSpans.forEach((span, ci) => {
        const colEl = document.createElement('div');
        colEl.className = 'row-col';
        const pct = (span / 12 * 100);
        if (rowGap > 0) {
          colEl.style.width = `calc(${pct}% - ${rowGap * (colSpans.length - 1) / colSpans.length}px)`;
        } else {
          colEl.style.width = `${pct}%`;
        }
        colEl.style.minHeight = '50px';
        colEl.setAttribute('data-span', span);

        // Show span label
        const spanLabel = document.createElement('span');
        spanLabel.className = 'row-col-label';
        spanLabel.textContent = `col-${span}`;
        colEl.appendChild(spanLabel);

        colEl.ondragover = (e) => { e.preventDefault(); e.stopPropagation(); colEl.classList.add('drag-over'); };
        colEl.ondragleave = () => colEl.classList.remove('drag-over');
        colEl.ondrop = (e) => { e.stopPropagation(); colEl.classList.remove('drag-over'); onColumnDrop(e, comp, ci); };

        if (comp.children[ci] && comp.children[ci].length > 0) {
          comp.children[ci].forEach(ch => colEl.appendChild(renderComponent(ch)));
        } else {
          colEl.innerHTML += '<p class="grid-cell-empty">Drop here</p>';
        }
        content.appendChild(colEl);
      });
      break;
    }
    case 'grid': case 'grid3': case 'grid4': {
      content.className = 'comp-grid';
      const cols = comp.cols || 3;
      const rows = comp.rows || 1;
      const gap = comp.gap || '0';
      content.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      content.style.gap = `${gap}px`;
      const totalCells = cols * rows;
      while ((comp.children || []).length < totalCells) { comp.children = comp.children || []; comp.children.push([]); }
      for (let ci = 0; ci < totalCells; ci++) {
        const cellEl = document.createElement('div');
        cellEl.className = 'grid-cell';
        cellEl.ondragover = (e) => { e.preventDefault(); e.stopPropagation(); cellEl.classList.add('drag-over'); };
        cellEl.ondragleave = () => cellEl.classList.remove('drag-over');
        cellEl.ondrop = (e) => { e.stopPropagation(); cellEl.classList.remove('drag-over'); onColumnDrop(e, comp, ci); };
        if (comp.children[ci] && comp.children[ci].length > 0) {
          comp.children[ci].forEach(ch => cellEl.appendChild(renderComponent(ch)));
        } else {
          cellEl.innerHTML = '<p class="grid-cell-empty">Drop here</p>';
        }
        content.appendChild(cellEl);
      }
      break;
    }
    case 'columns':
      content.className = 'comp-columns';
      (comp.children || [[], []]).forEach((col, ci) => {
        const colEl = document.createElement('div');
        colEl.className = 'col';
        colEl.ondragover = (e) => { e.preventDefault(); e.stopPropagation(); colEl.classList.add('drag-over'); };
        colEl.ondragleave = () => colEl.classList.remove('drag-over');
        colEl.ondrop = (e) => { e.stopPropagation(); colEl.classList.remove('drag-over'); onColumnDrop(e, comp, ci); };
        if (col.length > 0) {
          col.forEach(ch => colEl.appendChild(renderComponent(ch)));
        } else {
          colEl.innerHTML = '<p style="color:#aaa;text-align:center;font-size:12px;pointer-events:none;">Drop here</p>';
        }
        content.appendChild(colEl);
      });
      break;
  }

  wrapper.appendChild(content);
  return wrapper;
}

function onContainerDrop(e, containerComp) {
  e.preventDefault();
  clearDropIndicators();
  pushUndo();
  containerComp.children = containerComp.children || [];
  if (dragType === 'new') {
    containerComp.children.push(createComponent(dragData));
  } else if (dragType === 'reorder') {
    const comp = removeComponentById(dragData);
    if (comp) containerComp.children.push(comp);
  }
  dragType = null; dragData = null;
  renderCanvas(); saveState();
}

function onColumnDrop(e, columnsComp, colIndex) {
  e.preventDefault();
  clearDropIndicators();
  pushUndo();
  columnsComp.children = columnsComp.children || [[], []];
  if (dragType === 'new') {
    columnsComp.children[colIndex].push(createComponent(dragData));
  } else if (dragType === 'reorder') {
    const comp = removeComponentById(dragData);
    if (comp) columnsComp.children[colIndex].push(comp);
  }
  dragType = null; dragData = null;
  renderCanvas(); saveState();
}

// Build styles for the button element only (color, bg, radius, fontSize, width)
function buildButtonStyle(s) {
  let parts = [];
  if (s.fontSize) parts.push(`font-size:${s.fontSize}`);
  if (s.color) parts.push(`color:${s.color}`);
  if (s.backgroundColor) parts.push(`background-color:${s.backgroundColor}`);
  if (s.borderRadius) parts.push(`border-radius:${s.borderRadius}`);
  if (s.width) parts.push(`width:${s.width}`);
  if (s.height) parts.push(`height:${s.height}`);
  return parts.join(';');
}

// includePosition: emit position/top/left/... In the builder these live on the
// wrapper (not the content), so canvas rendering passes false. The export has no
// separate wrapper, so the element carries them itself — pass true (default).
function buildInlineStyle(s, includePosition = true) {
  let parts = [];
  if (s.fontSize) parts.push(`font-size:${s.fontSize}`);
  if (s.color) parts.push(`color:${s.color}`);
  if (s.backgroundColor) parts.push(`background-color:${s.backgroundColor}`);

  // Padding: individual sides override shorthand
  if (s.paddingTop || s.paddingRight || s.paddingBottom || s.paddingLeft) {
    const pt = s.paddingTop || '0px', pr = s.paddingRight || '0px';
    const pb = s.paddingBottom || '0px', pl = s.paddingLeft || '0px';
    parts.push(`padding:${pt} ${pr} ${pb} ${pl}`);
  } else if (s.padding) {
    parts.push(`padding:${s.padding}`);
  }

  // Margin: individual sides override shorthand
  if (s.marginTop || s.marginRight || s.marginBottom || s.marginLeft) {
    const mt = s.marginTop || '0px', mr = s.marginRight || '0px';
    const mb = s.marginBottom || '0px', ml = s.marginLeft || '0px';
    parts.push(`margin:${mt} ${mr} ${mb} ${ml}`);
  } else if (s.margin) {
    parts.push(`margin:${s.margin}`);
  }

  if (s.textAlign) parts.push(`text-align:${s.textAlign}`);
  if (s.borderRadius) parts.push(`border-radius:${s.borderRadius}`);

  // Size + position — on the canvas these live on the wrapper (so the content
  // fills it and stays resizable); in the export the element is standalone and
  // must carry them itself.
  if (includePosition) {
    if (s.width) parts.push(`width:${s.width}`);
    if (s.height) parts.push(`height:${s.height}`);
    if (s.position) parts.push(`position:${s.position}`);
    if (s.top) parts.push(`top:${s.top}`);
    if (s.left) parts.push(`left:${s.left}`);
    if (s.right) parts.push(`right:${s.right}`);
    if (s.bottom) parts.push(`bottom:${s.bottom}`);
    if (s.zIndex) parts.push(`z-index:${s.zIndex}`);
  }

  return parts.join(';');
}

// ========== SELECT & PROPERTIES ==========
function selectComponent(id) {
  selectedId = id;
  renderCanvas();
  renderProperties();
}

document.getElementById('canvas').addEventListener('click', (e) => {
  if (e.target === document.getElementById('canvas') || e.target === document.getElementById('canvas-empty')) {
    selectedId = null;
    renderCanvas();
    renderProperties();
  }
});

function renderProperties() {
  const body = document.getElementById('props-body');
  const typeLabel = document.getElementById('props-type');

  if (!selectedId) {
    typeLabel.textContent = '';
    body.innerHTML = `<div class="props-empty"><i class="fas fa-mouse-pointer"></i><p>Select a component on the canvas to edit its properties</p></div>`;
    return;
  }

  const comp = findComponentById(selectedId);
  if (!comp) return;

  const def = COMPONENTS.find(c => c.type === comp.type);
  typeLabel.textContent = def ? def.name : comp.type;
  const s = comp.styles || {};
  let html = '';

  // Content properties
  html += `<div class="prop-group"><div class="prop-group-title">Content</div>`;
  switch (comp.type) {
    case 'heading':
      html += propSelect('Tag', 'tag', comp.tag || 'h1', [['h1','H1'],['h2','H2'],['h3','H3'],['h4','H4'],['h5','H5'],['h6','H6']]);
      html += propText('Text', 'text', comp.text);
      break;
    case 'paragraph':
      html += propTextarea('Text', 'text', comp.text);
      break;
    case 'button':
      html += propText('Label', 'text', comp.text);
      break;
    case 'image':
      html += propText('Image URL', 'src', comp.src);
      html += propText('Alt Text', 'alt', comp.alt);
      break;
    case 'input':
      html += propText('Label / Title', 'label', comp.label || '');
      html += propText('Placeholder', 'placeholder', comp.placeholder);
      html += propSelect('Type', 'inputType', comp.inputType || 'text', [['text','Text'],['email','Email'],['password','Password'],['number','Number'],['tel','Phone'],['url','URL']]);
      break;
    case 'textarea':
      html += propText('Label / Title', 'label', comp.label || '');
      html += propText('Placeholder', 'placeholder', comp.placeholder);
      break;
    case 'link':
      html += propText('Text', 'text', comp.text);
      html += propText('URL', 'href', comp.href);
      break;
    case 'list':
      html += propTextarea('Items (one per line)', 'items', (comp.items||[]).join('\n'));
      break;
    case 'video':
      html += propText('Embed URL', 'src', comp.src);
      break;
    case 'spacer':
      html += propText('Height (px)', 'height', comp.height || '40');
      break;
    case 'nav':
      html += propTextarea('Links (one per line)', 'links', (comp.links||[]).join('\n'));
      break;
    case 'hero':
      html += propText('Title', 'title', comp.title);
      html += propText('Subtitle', 'subtitle', comp.subtitle);
      html += propText('Button Text', 'buttonText', comp.buttonText);
      break;
    case 'footer-simple':
      html += propTextarea('Links (one per line)', 'links', (comp.links||[]).join('\n'));
      html += propTextarea('Social Icons (one class per line)', 'socials', (comp.socials||[]).join('\n'));
      html += propText('Copyright', 'copyright', comp.copyright);
      break;
    case 'footer-columns':
      html += propText('Brand Name', 'brandName', comp.brandName);
      html += propTextarea('Brand Description', 'brandDesc', comp.brandDesc);
      html += propText('Column 1 Title', 'col1Title', comp.col1Title);
      html += propTextarea('Column 1 Links', 'col1Links', (comp.col1Links||[]).join('\n'));
      html += propText('Column 2 Title', 'col2Title', comp.col2Title);
      html += propTextarea('Column 2 Links', 'col2Links', (comp.col2Links||[]).join('\n'));
      html += propText('Column 3 Title', 'col3Title', comp.col3Title);
      html += propTextarea('Column 3 Links', 'col3Links', (comp.col3Links||[]).join('\n'));
      html += propText('Copyright', 'copyright', comp.copyright);
      break;
    case 'footer-cta':
      html += propText('Heading', 'heading', comp.heading);
      html += propTextarea('Subtext', 'subtext', comp.subtext);
      html += propText('Button Text', 'buttonText', comp.buttonText);
      html += propText('Placeholder', 'placeholder', comp.placeholder);
      html += propTextarea('Bottom Links', 'bottomLinks', (comp.bottomLinks||[]).join('\n'));
      html += propText('Copyright', 'copyright', comp.copyright);
      break;
    case 'table':
      html += `<div class="prop-row"><label>Table Data (CSV per row)</label>
        <textarea class="prop-table-input" onchange="updateTableData(this.value)">${(comp.rows||[]).map(r=>r.join(',')).join('\n')}</textarea></div>`;
      break;
    case 'htmlblock':
      html += propText('Label', 'label', comp.label || 'HTML Block');
      html += `<div class="prop-row"><label>Click any element on the canvas to edit it inline</label></div>`;
      html += `<div class="prop-row"><label>Source HTML</label>
        <textarea style="min-height:120px;font-family:monospace;font-size:0.75rem;line-height:1.4;" oninput="updateProp('html', this.value)">${escHtml(comp.html || '')}</textarea></div>`;
      break;
    case 'carousel':
      html += propTextarea('Image URLs (one per line)', 'slides', (comp.slides||[]).join('\n'));
      html += `<div class="prop-group-title" style="margin-top:10px;">Display</div>`;
      html += propSelect('Slides Per View', 'slidesPerView', comp.slidesPerView || '1', [['1','1'],['2','2'],['3','3'],['4','4'],['5','5'],['6','6']]);
      html += propText('Slide Gap (px)', 'slideGap', comp.slideGap || '0', '0');
      html += propText('Slide Height (px)', 'slideHeight', comp.slideHeight || '300', '300');
      html += propSelect('Effect', 'effect', comp.effect || 'slide', [['slide','Slide'],['fade','Fade']]);
      html += `<div class="prop-group-title" style="margin-top:10px;">Autoplay</div>`;
      html += propSelect('Autoplay', 'autoplay', comp.autoplay ? 'true' : 'false', [['true','Yes'],['false','No']]);
      html += propText('Interval (ms)', 'interval', comp.interval || '3000', '3000');
      html += propSelect('Pause on Hover', 'pauseOnHover', comp.pauseOnHover !== false ? 'true' : 'false', [['true','Yes'],['false','No']]);
      html += `<div class="prop-group-title" style="margin-top:10px;">Navigation</div>`;
      html += propSelect('Show Arrows', 'showArrows', comp.showArrows !== false ? 'true' : 'false', [['true','Yes'],['false','No']]);
      html += propSelect('Show Dots', 'showDots', comp.showDots !== false ? 'true' : 'false', [['true','Yes'],['false','No']]);
      html += propSelect('Loop', 'loop', comp.loop !== false ? 'true' : 'false', [['true','Yes'],['false','No']]);
      break;
    case 'row': case 'row-3': case 'row-4': case 'row-sidebar': case 'row-content':
      html += `<div class="prop-row"><label>Column Spans (must add up to 12)</label>
        <input type="text" value="${(comp.colSpans||[6,6]).join(', ')}" placeholder="e.g. 4, 4, 4"
          oninput="updateRowColSpans(this.value)" />
        </div>`;
      html += propText('Gap (px)', 'gap', comp.gap || '0', '0');
      html += `<div class="prop-row"><label style="font-size:0.68rem;color:#888;">Presets</label>
        <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">
          <button onclick="setRowPreset([12])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">12</button>
          <button onclick="setRowPreset([6,6])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">6+6</button>
          <button onclick="setRowPreset([4,4,4])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">4+4+4</button>
          <button onclick="setRowPreset([3,3,3,3])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">3+3+3+3</button>
          <button onclick="setRowPreset([2,2,2,2,2,2])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">2×6</button>
          <button onclick="setRowPreset([3,9])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">3+9</button>
          <button onclick="setRowPreset([9,3])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">9+3</button>
          <button onclick="setRowPreset([8,4])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">8+4</button>
          <button onclick="setRowPreset([4,8])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">4+8</button>
          <button onclick="setRowPreset([2,8,2])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">2+8+2</button>
          <button onclick="setRowPreset([3,6,3])" style="padding:3px 8px;background:#313244;border:1px solid #3b3b52;border-radius:4px;color:#ccc;font-size:0.7rem;cursor:pointer;">3+6+3</button>
        </div></div>`;
      break;
    case 'grid': case 'grid3': case 'grid4':
      html += propText('Columns', 'cols', comp.cols || 3, 'e.g. 3');
      html += propText('Rows', 'rows', comp.rows || 1, 'e.g. 2');
      html += propText('Gap (px)', 'gap', comp.gap || '0', '0');
      break;
    case 'container': case 'divider': case 'columns':
      html += `<p style="color:var(--text-dim);font-size:0.78rem;">No content properties</p>`;
      break;
  }
  html += '</div>';

  // Style properties
  html += `<div class="prop-group"><div class="prop-group-title">Styles</div>`;
  html += propColor('Color', 'color', s.color || '');
  html += propColor('Background', 'backgroundColor', s.backgroundColor || '');
  html += propText('Font Size', 'fontSize', s.fontSize || '', 'e.g. 16px');
  html += propSelect('Text Align', 'textAlign', s.textAlign || '', [['','Default'],['left','Left'],['center','Center'],['right','Right']]);

  // Padding (4-side)
  html += `<div class="prop-row"><label>Padding</label></div>`;
  html += `<div class="prop-row-inline">`;
  html += propText('Top', 'paddingTop', s.paddingTop || '', '0px');
  html += propText('Right', 'paddingRight', s.paddingRight || '', '0px');
  html += propText('Bottom', 'paddingBottom', s.paddingBottom || '', '0px');
  html += propText('Left', 'paddingLeft', s.paddingLeft || '', '0px');
  html += `</div>`;
  html += propText('All Sides', 'padding', s.padding || '', 'e.g. 10px or 10px 20px');

  // Margin (4-side)
  html += `<div class="prop-row"><label>Margin</label></div>`;
  html += `<div class="prop-row-inline">`;
  html += propText('Top', 'marginTop', s.marginTop || '', '0px');
  html += propText('Right', 'marginRight', s.marginRight || '', '0px');
  html += propText('Bottom', 'marginBottom', s.marginBottom || '', '0px');
  html += propText('Left', 'marginLeft', s.marginLeft || '', '0px');
  html += `</div>`;
  html += propText('All Sides', 'margin', s.margin || '', 'e.g. 10px or 40px auto');

  html += `<div class="prop-row-inline">`;
  html += propText('Width', 'width', s.width || '', 'e.g. 100%');
  html += propText('Height', 'height_style', s.height || '', 'e.g. auto');
  html += `</div>`;
  html += propText('Border Radius', 'borderRadius', s.borderRadius || '', 'e.g. 8px');
  html += '</div>';

  // Position section
  html += `<div class="prop-group"><div class="prop-group-title">Position</div>`;
  html += propSelect('Mode', 'position', s.position || '', [['','Normal (flow)'],['absolute','Free Position'],['relative','Relative']]);
  if (s.position === 'absolute' || s.position === 'relative') {
    html += `<div class="prop-row-inline">`;
    html += propText('Top', 'top', s.top || '', 'e.g. 50px');
    html += propText('Left', 'left', s.left || '', 'e.g. 100px');
    html += `</div>`;
    html += `<div class="prop-row-inline">`;
    html += propText('Right', 'right', s.right || '', 'auto');
    html += propText('Bottom', 'bottom', s.bottom || '', 'auto');
    html += `</div>`;
    html += propText('Z-Index', 'zIndex', s.zIndex || '', 'e.g. 10');
  }
  if (s.position === 'absolute') {
    html += `<div class="prop-row"><label style="font-size:0.68rem;color:#10b981;"><i class="fas fa-arrows-alt"></i> Drag this component on the canvas to move it freely</label></div>`;
  }
  html += '</div>';

  body.innerHTML = html;
}

function propText(label, key, value, placeholder) {
  return `<div class="prop-row"><label>${label}</label>
    <input type="text" value="${escAttr(value)}" placeholder="${placeholder||''}"
      oninput="updateProp('${key}', this.value)" /></div>`;
}

function propTextarea(label, key, value) {
  return `<div class="prop-row"><label>${label}</label>
    <textarea oninput="updateProp('${key}', this.value)">${escHtml(value)}</textarea></div>`;
}

function propSelect(label, key, value, options) {
  const opts = options.map(([v, l]) => `<option value="${v}" ${v===value?'selected':''}>${l}</option>`).join('');
  return `<div class="prop-row"><label>${label}</label>
    <select onchange="updateProp('${key}', this.value)">${opts}</select></div>`;
}

function propColor(label, key, value) {
  return `<div class="prop-row"><label>${label}</label>
    <div class="prop-color-row">
      <input type="color" value="${value || '#000000'}" oninput="updateStyle('${key}', this.value);this.nextElementSibling.value=this.value" />
      <input type="text" value="${escAttr(value)}" placeholder="#000000"
        oninput="updateStyle('${key}', this.value)" />
    </div></div>`;
}

function escAttr(s) { return String(s||'').replace(/"/g, '&quot;'); }
function escHtml(s) { return String(s||'').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

let _undoDebounce = null;
function pushUndoDebounced() {
  if (_undoDebounce) clearTimeout(_undoDebounce);
  _undoDebounce = setTimeout(() => { pushUndo(); _undoDebounce = null; }, 500);
  // Push immediately on first call in a burst
  if (undoStack.length === 0 || _undoDebounce === null) pushUndo();
}

function updateProp(key, value) {
  pushUndoDebounced();
  const comp = findComponentById(selectedId);
  if (!comp) return;

  // Style props
  const stylePropKeys = ['fontSize','color','backgroundColor','padding','margin','textAlign','width','height_style','borderRadius','paddingTop','paddingRight','paddingBottom','paddingLeft','marginTop','marginRight','marginBottom','marginLeft','position','top','left','right','bottom','zIndex'];
  if (stylePropKeys.includes(key)) {
    updateStyle(key === 'height_style' ? 'height' : key, value);
    return;
  }

  // Special cases
  const arrayKeys = ['items','links','slides','socials','col1Links','col2Links','col3Links','bottomLinks'];
  if (arrayKeys.includes(key)) {
    comp[key] = value.split('\n').filter(l => l.trim());
  } else if (['autoplay','pauseOnHover','loop','showArrows','showDots'].includes(key)) {
    comp[key] = value === 'true';
  } else if (key === 'cols' || key === 'rows') {
    comp[key] = Math.max(1, parseInt(value) || 1);
    // Resize children array to match total cells
    const totalCells = (comp.cols || 3) * (comp.rows || 1);
    comp.children = comp.children || [];
    while (comp.children.length < totalCells) comp.children.push([]);
    // Don't shrink to avoid losing content — extra cells stay
  } else {
    comp[key] = value;
  }
  renderCanvas(); saveState();
}

function updateStyle(key, value) {
  pushUndoDebounced();
  const comp = findComponentById(selectedId);
  if (!comp) return;
  comp.styles = comp.styles || {};
  if (value) comp.styles[key] = value;
  else delete comp.styles[key];
  renderCanvas(); saveState();
}

function updateTableData(value) {
  const comp = findComponentById(selectedId);
  if (!comp) return;
  comp.rows = value.split('\n').map(r => r.split(',').map(c => c.trim()));
  renderCanvas(); saveState();
}

function updateRowColSpans(value) {
  pushUndoDebounced();
  const comp = findComponentById(selectedId);
  if (!comp) return;
  const spans = value.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n) && n > 0);
  if (spans.length === 0) return;
  comp.colSpans = spans;
  // Resize children array
  comp.children = comp.children || [];
  while (comp.children.length < spans.length) comp.children.push([]);
  renderCanvas(); saveState();
}

function setRowPreset(spans) {
  pushUndo();
  const comp = findComponentById(selectedId);
  if (!comp) return;
  comp.colSpans = spans;
  comp.children = comp.children || [];
  while (comp.children.length < spans.length) comp.children.push([]);
  renderCanvas(); renderProperties(); saveState();
}

// ========== DEVICE PREVIEW ==========
function setDevice(device, btn) {
  const canvas = document.getElementById('canvas');
  canvas.classList.remove('tablet', 'mobile');
  if (device !== 'desktop') canvas.classList.add(device);
  document.querySelectorAll('.device-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

// ========== PREVIEW ==========
function openPreview() {
  const overlay = document.getElementById('preview-overlay');
  const iframe = document.getElementById('preview-iframe');
  const html = generateFullHTML();
  overlay.classList.add('active');
  // Write into iframe for isolated clean render
  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();
}

function closePreview() {
  document.getElementById('preview-overlay').classList.remove('active');
}

// ========== EXPORT ==========
function openExport() {
  const code = generateFullHTML();
  document.getElementById('export-code').textContent = code;
  document.getElementById('export-modal').classList.add('active');
}

function closeExport() {
  document.getElementById('export-modal').classList.remove('active');
}

function copyExport() {
  const code = document.getElementById('export-code').textContent;
  navigator.clipboard.writeText(code);
  const btn = event.target.closest('.modal-btn');
  btn.innerHTML = '<i class="fas fa-check"></i> Copied!';
  setTimeout(() => { btn.innerHTML = '<i class="fas fa-copy"></i> Copy'; }, 2000);
}

function downloadExport() {
  const code = document.getElementById('export-code').textContent;
  const blob = new Blob([code], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'page.html';
  a.click();
  URL.revokeObjectURL(a.href);
}

// ========== HTML GENERATION ==========
// Measure how tall the free-canvas page needs to be from the live layout,
// so the exported page reserves room for absolutely-positioned elements.
function computeCanvasHeight() {
  const canvas = document.getElementById('canvas');
  if (!canvas) return 600;
  let maxBottom = 0;
  canvas.querySelectorAll(':scope > .canvas-component').forEach(el => {
    maxBottom = Math.max(maxBottom, el.offsetTop + el.offsetHeight);
  });
  return Math.max(600, Math.ceil(maxBottom) + 40);
}

// Wrap the page in a centered, positioned canvas so absolute coordinates
// render the same way they look in the builder.
function wrapCanvas(inner) {
  const h = computeCanvasHeight();
  return `<div class="fc-canvas" style="position:relative;max-width:1200px;margin:0 auto;min-height:${h}px;">\n    ${inner}\n  </div>`;
}

function generateCleanHTML(forPreview) {
  return wrapCanvas(canvasComponents.map(c => generateComponentHTML(c)).join('\n'));
}

function generateFullHTML() {
  let body = wrapCanvas(canvasComponents.map(c => generateComponentHTML(c)).join('\n    '));
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>My Page</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #1a1a2e;
      background: #ffffff;
    }

    /* Headings */
    h1 { padding: 16px 20px; font-size: 28px; font-weight: 700; }
    h2 { padding: 14px 20px; font-size: 24px; font-weight: 700; }
    h3 { padding: 12px 20px; font-size: 20px; font-weight: 600; }
    h4 { padding: 10px 20px; font-size: 18px; font-weight: 600; }
    h5 { padding: 8px 20px; font-size: 16px; font-weight: 600; }
    h6 { padding: 8px 20px; font-size: 14px; font-weight: 600; }

    /* Paragraph */
    p { padding: 12px 20px; font-size: 16px; line-height: 1.6; color: #444; }

    /* Button */
    button {
      padding: 10px 28px; background: #7c3aed; color: white;
      border: none; border-radius: 6px; font-size: 15px;
      cursor: pointer; font-family: inherit; margin: 12px 20px;
    }
    button:hover { opacity: 0.9; }

    /* Image */
    img {
      max-width: 100%; height: auto; border-radius: 6px;
      display: block; margin: 12px 20px;
    }

    /* Input */
    input[type="text"], input[type="email"], input[type="password"],
    input[type="number"], input[type="tel"], input[type="url"] {
      width: calc(100% - 40px); padding: 10px 14px;
      border: 1px solid #d1d5db; border-radius: 6px;
      font-size: 14px; font-family: inherit;
      margin: 12px 20px; outline: none;
    }
    input:focus { border-color: #7c3aed; }

    /* Textarea */
    textarea {
      width: calc(100% - 40px); padding: 10px 14px;
      border: 1px solid #d1d5db; border-radius: 6px;
      font-size: 14px; min-height: 80px; font-family: inherit;
      margin: 12px 20px; resize: vertical; outline: none;
    }
    textarea:focus { border-color: #7c3aed; }

    /* Divider */
    hr {
      border: none; height: 2px; background: #e5e7eb;
      margin: 8px 20px;
    }

    /* Container */
    .container {
      padding: 20px; border: 2px dashed #e5e7eb;
      border-radius: 8px; margin: 12px 20px; min-height: 60px;
    }

    /* Link */
    a { color: #7c3aed; text-decoration: underline; font-size: 16px; padding: 12px 20px; display: inline-block; }

    /* List */
    ul {
      padding: 12px 20px 12px 44px; color: #444;
      font-size: 15px; line-height: 1.8;
    }

    /* Table */
    table {
      width: calc(100% - 40px); border-collapse: collapse;
      font-size: 14px; margin: 12px 20px;
    }
    th, td {
      border: 1px solid #d1d5db; padding: 8px 12px; text-align: left;
    }
    th { background: #f3f4f6; font-weight: 600; }

    /* Video */
    iframe {
      width: calc(100% - 40px); height: 315px;
      border: none; border-radius: 6px; margin: 12px 20px;
      display: block;
    }

    /* Navigation */
    .nav {
      display: flex; gap: 16px; padding: 12px 20px;
      background: #f3f4f6; align-items: center;
    }
    .nav a {
      color: #333; text-decoration: none; font-size: 15px;
      font-weight: 500;
    }
    .nav a:hover { color: #7c3aed; }

    /* Hero */
    .hero {
      padding: 60px 40px; text-align: center;
      background: linear-gradient(135deg, #7c3aed, #2563eb);
      color: white;
    }
    .hero h1 {
      font-size: 36px; margin-bottom: 12px;
      padding: 0; color: white;
    }
    .hero p {
      font-size: 18px; opacity: 0.9; margin-bottom: 20px;
      padding: 0; color: white;
    }
    .hero button {
      padding: 12px 32px; background: white; color: #7c3aed;
      border: none; border-radius: 6px; font-size: 16px;
      font-weight: 600; cursor: pointer; margin: 0;
    }
    .hero button:hover { opacity: 0.9; }

    /* Columns */
    .columns { display: flex; gap: 0; padding: 0; }
    .columns .col { flex: 1; }

    /* Bootstrap-style Row Grid */
    .row { display: flex; flex-wrap: wrap; }
    .row > [class^="col-"] { box-sizing: border-box; }
    @media (max-width: 768px) {
      .row { flex-direction: column; }
      .row > [class^="col-"] { width: 100% !important; }
    }

    /* Grid */
    .grid {
      padding: 12px 20px;
      display: grid;
      gap: 16px;
    }
    .grid-cell {
      min-height: 60px;
      padding: 16px;
      border-radius: 8px;
    }

    /* Footer Simple */
    .footer-simple {
      background: #1a1a2e; color: #ccc;
      padding: 30px 40px; text-align: center;
    }
    .footer-simple .footer-links {
      display: flex; justify-content: center; gap: 24px;
      margin-bottom: 16px; flex-wrap: wrap;
    }
    .footer-simple .footer-links a {
      color: #a78bfa; text-decoration: none; font-size: 14px;
      padding: 0; display: inline;
    }
    .footer-simple .footer-links a:hover { text-decoration: underline; }
    .footer-simple .footer-social {
      display: flex; justify-content: center; gap: 16px;
      margin-bottom: 16px;
    }
    .footer-simple .footer-social a {
      color: #888; font-size: 18px; text-decoration: none;
      padding: 0; display: inline;
    }
    .footer-simple .footer-social a:hover { color: #a78bfa; }
    .footer-simple .footer-copy { font-size: 13px; color: #666; }

    /* Footer Columns */
    .footer-columns {
      background: #111827; color: #d1d5db;
      padding: 40px; display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr; gap: 32px;
    }
    .footer-columns .footer-brand h3 {
      color: white; font-size: 20px; margin-bottom: 10px; padding: 0;
    }
    .footer-columns .footer-brand p {
      font-size: 13px; color: #9ca3af; line-height: 1.6; padding: 0;
    }
    .footer-columns .footer-col h4 {
      color: white; font-size: 14px; margin-bottom: 14px;
      text-transform: uppercase; letter-spacing: 1px; padding: 0;
    }
    .footer-columns .footer-col ul {
      list-style: none; padding: 0;
    }
    .footer-columns .footer-col ul li { margin-bottom: 8px; }
    .footer-columns .footer-col ul li a {
      color: #9ca3af; text-decoration: none; font-size: 14px;
      padding: 0; display: inline;
    }
    .footer-columns .footer-col ul li a:hover { color: white; }
    .footer-columns .footer-bottom {
      grid-column: 1 / -1; border-top: 1px solid #374151;
      padding-top: 20px; text-align: center; font-size: 13px; color: #6b7280;
    }

    /* Footer CTA */
    .footer-cta {
      background: linear-gradient(135deg, #1e1e2e, #111827);
      color: white; padding: 50px 40px; text-align: center;
    }
    .footer-cta h2 { font-size: 28px; margin-bottom: 10px; padding: 0; color: white; }
    .footer-cta p {
      font-size: 16px; color: #9ca3af; margin-bottom: 24px; padding: 0;
      max-width: 500px; margin-left: auto; margin-right: auto;
    }
    .footer-cta .cta-input-row {
      display: flex; justify-content: center; gap: 10px;
      max-width: 450px; margin: 0 auto 24px;
    }
    .footer-cta .cta-input-row input {
      flex: 1; padding: 12px 16px; border-radius: 8px;
      border: 1px solid #374151; background: #1f2937;
      color: white; font-size: 14px; width: auto; margin: 0;
    }
    .footer-cta .cta-input-row button {
      padding: 12px 24px; background: #7c3aed; color: white;
      border: none; border-radius: 8px; font-size: 14px;
      font-weight: 600; cursor: pointer; margin: 0;
    }
    .footer-cta .cta-input-row button:hover { background: #6d28d9; }
    .footer-cta .footer-bottom-links {
      display: flex; justify-content: center; gap: 20px; margin-top: 16px;
    }
    .footer-cta .footer-bottom-links a {
      color: #6b7280; font-size: 13px; text-decoration: none;
      padding: 0; display: inline;
    }
    .footer-cta .footer-bottom-links a:hover { color: white; }
    .footer-cta .footer-copy { margin-top: 16px; font-size: 13px; color: #6b7280; }

    /* Carousel */
    .carousel {
      position: relative; overflow: hidden;
      padding: 12px 20px;
    }
    .carousel-track {
      display: flex; transition: transform 0.5s ease;
    }
    .carousel-slide {
      flex-shrink: 0;
    }
    .carousel-btn {
      position: absolute; top: 50%; transform: translateY(-50%);
      background: rgba(0,0,0,0.5); color: white; border: none;
      width: 40px; height: 40px; border-radius: 50%;
      cursor: pointer; font-size: 18px; display: flex;
      align-items: center; justify-content: center;
      transition: background 0.2s; z-index: 2;
    }
    .carousel-btn:hover { background: rgba(0,0,0,0.8); }
    .carousel-btn.prev { left: 16px; }
    .carousel-btn.next { right: 16px; }
    .carousel-dots {
      display: flex; justify-content: center; gap: 8px;
      margin-top: 12px;
    }
    .carousel-dot {
      width: 12px; height: 12px; border-radius: 50%;
      background: #d1d5db; border: none; cursor: pointer;
      transition: background 0.2s;
    }
    .carousel-dot.active { background: #7c3aed; }

    /* Free-canvas: elements placed at exact coordinates carry position:absolute
       inline. Cancel the default tag margins/widths that would otherwise shift
       or stretch them, so the page matches the builder 1:1. Scoped to positioned
       elements only, so flowing (AI-cloned) sections are left untouched. */
    .fc-canvas > [style*="position:absolute"] { margin: 0 !important; }
    /* Text tags: builder shows them without the flow padding, so match here. */
    .fc-canvas > h1[style*="position:absolute"], .fc-canvas > h2[style*="position:absolute"],
    .fc-canvas > h3[style*="position:absolute"], .fc-canvas > h4[style*="position:absolute"],
    .fc-canvas > h5[style*="position:absolute"], .fc-canvas > h6[style*="position:absolute"],
    .fc-canvas > p[style*="position:absolute"] { padding: 0; }
    /* Don't let the global full-width input rule stretch positioned fields;
       their own inline width (set on drop / resize) takes over. */
    .fc-canvas > input[style*="position:absolute"],
    .fc-canvas > textarea[style*="position:absolute"],
    .fc-canvas > select[style*="position:absolute"] { width: auto; }
  </style>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css" />
</head>
<body>
    ${body}
</body>
</html>`;
}

function generateComponentHTML(comp, indent) {
  indent = indent || '    ';
  const s = comp.styles || {};
  const style = buildInlineStyle(s);
  const sa = style ? ` style="${style}"` : '';

  switch (comp.type) {
    case 'heading':
      return `${indent}<${comp.tag||'h1'}${sa}>${comp.text}</${comp.tag||'h1'}>`;
    case 'paragraph':
      return `${indent}<p${sa}>${comp.text}</p>`;
    case 'button':
      return `${indent}<button${sa}>${comp.text}</button>`;
    case 'image':
      return `${indent}<img src="${comp.src}" alt="${comp.alt}"${sa} />`;
    case 'input':
      return `${comp.label ? `${indent}<label style="display:block;margin-bottom:4px;font-size:14px;font-weight:500;color:#333;">${comp.label}</label>\n` : ''}${indent}<input type="${comp.inputType||'text'}" placeholder="${comp.placeholder}"${sa} />`;
    case 'textarea':
      return `${comp.label ? `${indent}<label style="display:block;margin-bottom:4px;font-size:14px;font-weight:500;color:#333;">${comp.label}</label>\n` : ''}${indent}<textarea placeholder="${comp.placeholder}"${sa}></textarea>`;
    case 'divider':
      return `${indent}<hr${sa} />`;
    case 'link':
      return `${indent}<a href="${comp.href}"${sa}>${comp.text}</a>`;
    case 'list':
      return `${indent}<ul${sa}>\n${(comp.items||[]).map(i=>`${indent}  <li>${i}</li>`).join('\n')}\n${indent}</ul>`;
    case 'table': {
      let h = `${indent}<table${sa}>\n`;
      (comp.rows||[]).forEach((row,ri) => {
        const tag = ri===0?'th':'td';
        h += `${indent}  <tr>${row.map(c=>`<${tag}>${c}</${tag}>`).join('')}</tr>\n`;
      });
      return h + `${indent}</table>`;
    }
    case 'htmlblock':
      return `${indent}<!-- ${comp.label || 'HTML Block'} -->\n${indent}${comp.html || ''}`;
    case 'video':
      return `${indent}<iframe src="${comp.src}" width="100%" height="315" frameborder="0" allowfullscreen${sa}></iframe>`;
    case 'spacer':
      return `${indent}<div style="height:${comp.height||40}px;"></div>`;
    case 'carousel': {
      const slides = comp.slides || [];
      const autoplay = comp.autoplay !== false;
      const interval = comp.interval || '3000';
      const perView = parseInt(comp.slidesPerView) || 1;
      const gap = parseInt(comp.slideGap) || 0;
      const height = comp.slideHeight || '300';
      const effect = comp.effect || 'slide';
      const loop = comp.loop !== false;
      const showArrows = comp.showArrows !== false;
      const showDots = comp.showDots !== false;
      const pauseOnHover = comp.pauseOnHover !== false;
      const uid = 'carousel_' + Math.random().toString(36).slice(2, 8);
      const slideW = 100 / perView;

      let slidesHtml = slides.map((src, i) => {
        const fadeStyle = effect === 'fade' ? `opacity:${i===0?1:0};position:${i===0?'relative':'absolute'};top:0;left:0;transition:opacity 0.5s ease;` : '';
        return `${indent}      <div class="carousel-slide" style="min-width:calc(${slideW}% - ${gap*(perView-1)/perView}px);flex-shrink:0;padding:0 ${gap/2}px;${fadeStyle}"><img src="${src}" alt="Slide ${i+1}" style="width:100%;height:${height}px;object-fit:cover;border-radius:8px;display:block;" /></div>`;
      }).join('\n');

      let dotsHtml = showDots ? `${indent}    <div class="carousel-dots">\n${slides.map((_, i) =>
        `${indent}      <button class="carousel-dot${i===0?' active':''}" onclick="${uid}_goto(${i})"></button>`
      ).join('\n')}\n${indent}    </div>` : '';

      let arrowsPrev = showArrows ? `${indent}    <button class="carousel-btn prev" onclick="${uid}_move(-1)"><i class="fas fa-chevron-left"></i></button>` : '';
      let arrowsNext = showArrows ? `${indent}    <button class="carousel-btn next" onclick="${uid}_move(1)"><i class="fas fa-chevron-right"></i></button>` : '';

      const trackStyle = effect === 'fade' ? 'position:relative;' : `display:flex;transition:transform 0.5s ease;margin:0 -${gap/2}px;`;

      return `${indent}<div class="carousel"${sa}>
${arrowsPrev}
${indent}    <div class="carousel-track" id="${uid}_track" style="${trackStyle}">
${slidesHtml}
${indent}    </div>
${arrowsNext}
${dotsHtml}
${indent}    <script>
${indent}    (function(){
${indent}      var idx=0,len=${slides.length},perView=${perView},loop=${loop},effect='${effect}';
${indent}      var track=document.getElementById('${uid}_track');
${indent}      var dots=track.parentElement.querySelectorAll('.carousel-dot');
${indent}      var slides=track.querySelectorAll('.carousel-slide');
${indent}      var paused=false;
${indent}      var maxIdx=loop?len-1:Math.max(0,len-perView);
${indent}      function update(){
${indent}        if(effect==='fade'){
${indent}          slides.forEach(function(s,i){s.style.opacity=i===idx?'1':'0';s.style.position=i===0?'relative':'absolute';});
${indent}        }else{
${indent}          var sw=${slideW};track.style.transform='translateX(-'+(idx*sw)+'%)';
${indent}        }
${indent}        dots.forEach(function(d,i){d.classList.toggle('active',i===idx);});
${indent}      }
${indent}      window.${uid}_move=function(d){
${indent}        if(loop){idx=(idx+d+len)%len;}else{idx=Math.max(0,Math.min(maxIdx,idx+d));}update();
${indent}      };
${indent}      window.${uid}_goto=function(i){idx=i;update();};
${indent}      ${autoplay ? `var timer=setInterval(function(){if(!paused){if(loop){idx=(idx+1)%len;}else{idx=idx>=maxIdx?0:idx+1;}update();}},${interval});` : ''}
${indent}      ${pauseOnHover ? `track.parentElement.addEventListener('mouseenter',function(){paused=true;});track.parentElement.addEventListener('mouseleave',function(){paused=false;});` : ''}
${indent}    })();
${indent}    <\/script>
${indent}</div>`;
    }
    case 'nav':
      return `${indent}<nav class="nav"${sa}>\n${(comp.links||[]).map(l=>`${indent}  <a href="#">${l}</a>`).join('\n')}\n${indent}</nav>`;
    case 'hero':
      return `${indent}<section class="hero"${sa}>\n${indent}  <h1>${comp.title}</h1>\n${indent}  <p>${comp.subtitle}</p>\n${indent}  <button>${comp.buttonText}</button>\n${indent}</section>`;
    case 'footer-simple':
      return `${indent}<footer class="footer-simple"${sa}>
${indent}  <div class="footer-links">
${(comp.links||[]).map(l => `${indent}    <a href="#">${l}</a>`).join('\n')}
${indent}  </div>
${indent}  <div class="footer-social">
${(comp.socials||[]).map(ic => `${indent}    <a href="#"><i class="${ic}"></i></a>`).join('\n')}
${indent}  </div>
${indent}  <div class="footer-copy">&copy; ${comp.copyright}</div>
${indent}</footer>`;
    case 'footer-columns':
      return `${indent}<footer class="footer-columns"${sa}>
${indent}  <div class="footer-brand">
${indent}    <h3>${comp.brandName}</h3>
${indent}    <p>${comp.brandDesc}</p>
${indent}  </div>
${indent}  <div class="footer-col">
${indent}    <h4>${comp.col1Title}</h4>
${indent}    <ul>
${(comp.col1Links||[]).map(l => `${indent}      <li><a href="#">${l}</a></li>`).join('\n')}
${indent}    </ul>
${indent}  </div>
${indent}  <div class="footer-col">
${indent}    <h4>${comp.col2Title}</h4>
${indent}    <ul>
${(comp.col2Links||[]).map(l => `${indent}      <li><a href="#">${l}</a></li>`).join('\n')}
${indent}    </ul>
${indent}  </div>
${indent}  <div class="footer-col">
${indent}    <h4>${comp.col3Title}</h4>
${indent}    <ul>
${(comp.col3Links||[]).map(l => `${indent}      <li><a href="#">${l}</a></li>`).join('\n')}
${indent}    </ul>
${indent}  </div>
${indent}  <div class="footer-bottom">&copy; ${comp.copyright}</div>
${indent}</footer>`;
    case 'footer-cta':
      return `${indent}<footer class="footer-cta"${sa}>
${indent}  <h2>${comp.heading}</h2>
${indent}  <p>${comp.subtext}</p>
${indent}  <div class="cta-input-row">
${indent}    <input type="email" placeholder="${comp.placeholder}" />
${indent}    <button>${comp.buttonText}</button>
${indent}  </div>
${indent}  <div class="footer-bottom-links">
${(comp.bottomLinks||[]).map(l => `${indent}    <a href="#">${l}</a>`).join('\n')}
${indent}  </div>
${indent}  <div class="footer-copy">&copy; ${comp.copyright}</div>
${indent}</footer>`;
    case 'container': {
      let inner = (comp.children||[]).map(ch => generateComponentHTML(ch, indent+'  ')).join('\n');
      return `${indent}<div class="container"${sa}>\n${inner}\n${indent}</div>`;
    }
    case 'row': case 'row-3': case 'row-4': case 'row-sidebar': case 'row-content': {
      const rSpans = comp.colSpans || [6, 6];
      const rGap = parseInt(comp.gap) || 0;
      const rStyle = `display:flex;flex-wrap:wrap;gap:${rGap}px;${style ? style + ';' : ''}`;
      let rowCols = rSpans.map((span, ci) => {
        const pct = (span / 12 * 100);
        const w = rGap > 0 ? `calc(${pct}% - ${rGap * (rSpans.length - 1) / rSpans.length}px)` : `${pct}%`;
        const children = (comp.children || [])[ci] || [];
        let inner = children.map(ch => generateComponentHTML(ch, indent + '    ')).join('\n');
        return `${indent}  <div class="col-${span}" style="width:${w};">\n${inner}\n${indent}  </div>`;
      }).join('\n');
      return `${indent}<div class="row" style="${rStyle}">\n${rowCols}\n${indent}</div>`;
    }
    case 'grid': case 'grid3': case 'grid4': {
      const gcols = comp.cols || 3;
      const grows = comp.rows || 1;
      const ggap = comp.gap || '16';
      const totalCells = gcols * grows;
      // Build inline style with grid props + any custom styles
      let gparts = [];
      gparts.push(`display:grid`);
      gparts.push(`grid-template-columns:repeat(${gcols},1fr)`);
      gparts.push(`gap:${ggap}px`);
      gparts.push(`padding:12px 20px`);
      if (s.backgroundColor) gparts.push(`background-color:${s.backgroundColor}`);
      if (s.margin) gparts.push(`margin:${s.margin}`);
      if (s.width) gparts.push(`width:${s.width}`);
      if (s.borderRadius) gparts.push(`border-radius:${s.borderRadius}`);
      const gstyle = gparts.join(';');

      // Ensure children count matches
      const children = comp.children || [];
      let cellsHtml = '';
      for (let ci = 0; ci < totalCells; ci++) {
        const cellChildren = children[ci] || [];
        if (cellChildren.length > 0) {
          let inner = cellChildren.map(ch => generateComponentHTML(ch, indent + '    ')).join('\n');
          cellsHtml += `${indent}  <div class="grid-cell">\n${inner}\n${indent}  </div>\n`;
        } else {
          cellsHtml += `${indent}  <div class="grid-cell"></div>\n`;
        }
      }
      return `${indent}<div class="grid" style="${gstyle}">\n${cellsHtml}${indent}</div>`;
    }
    case 'columns': {
      let cols = (comp.children||[[],[]]).map(col => {
        let inner = col.map(ch => generateComponentHTML(ch, indent+'    ')).join('\n');
        return `${indent}  <div class="col">\n${inner}\n${indent}  </div>`;
      }).join('\n');
      return `${indent}<div class="columns"${sa}>\n${cols}\n${indent}</div>`;
    }
    default:
      return '';
  }
}

// ========== PERSISTENCE ==========
function saveState() {
  try {
    localStorage.setItem('pagebuilder_state', JSON.stringify({ canvasComponents, idCounter }));
  } catch(e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem('pagebuilder_state');
    if (raw) {
      const data = JSON.parse(raw);
      canvasComponents = data.canvasComponents || [];
      idCounter = data.idCounter || 0;
    }
  } catch(e) {}
}

function clearCanvas() {
  if (!confirm('Clear all components from the canvas?')) return;
  pushUndo();
  canvasComponents = [];
  selectedId = null;
  idCounter = 0;
  renderCanvas();
  renderProperties();
  saveState();
}

// ========== AI PAGE GENERATOR ==========
let uploadedImageBase64 = null;
let capturedSiteData = null;

function openAIGenerator() {
  document.getElementById('ai-modal').classList.add('active');
  document.getElementById('ai-prompt').focus();
  document.getElementById('ai-error').classList.remove('visible');
}

function closeAIGenerator() {
  document.getElementById('ai-modal').classList.remove('active');
}

function setAIPrompt(text) {
  document.getElementById('ai-prompt').value = text;
  document.getElementById('ai-prompt').focus();
}

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 4 * 1024 * 1024) {
    showAIError('Image too large. Maximum 4MB allowed.');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    uploadedImageBase64 = e.target.result;
    document.getElementById('ai-preview-img').src = uploadedImageBase64;
    document.getElementById('ai-upload-placeholder').style.display = 'none';
    document.getElementById('ai-upload-preview').style.display = 'block';
    document.getElementById('ai-upload-zone').classList.add('has-image');
  };
  reader.readAsDataURL(file);
}

// ========== URL SCREENSHOT FETCH ==========
async function fetchSiteScreenshot() {
  const urlInput = document.getElementById('ai-url-input');
  const statusEl = document.getElementById('ai-url-status');
  const fetchBtn = document.getElementById('ai-url-fetch-btn');
  const url = urlInput.value.trim();

  if (!url) {
    statusEl.className = 'ai-url-status error';
    statusEl.textContent = 'Please enter a URL.';
    return;
  }

  // Basic URL validation
  try { new URL(url); } catch {
    statusEl.className = 'ai-url-status error';
    statusEl.textContent = 'Please enter a valid URL (e.g. https://example.com)';
    return;
  }

  fetchBtn.disabled = true;
  statusEl.className = 'ai-url-status loading';
  statusEl.innerHTML = '<div class="spinner" style="width:12px;height:12px;border:2px solid rgba(167,139,250,0.3);border-top-color:#a78bfa;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block;"></div> Capturing screenshot...';

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    const res = await fetch('/api/screenshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const data = await res.json();

    if (data.error) {
      statusEl.className = 'ai-url-status error';
      statusEl.textContent = data.error;
      fetchBtn.disabled = false;
      return;
    }

    // Set the screenshot — use preview for display, full image for AI
    uploadedImageBase64 = data.image;
    capturedSiteData = data.siteData || null;
    document.getElementById('ai-preview-img').src = data.preview || data.image;
    document.getElementById('ai-upload-placeholder').style.display = 'none';
    document.getElementById('ai-upload-preview').style.display = 'block';
    document.getElementById('ai-upload-zone').classList.add('has-image');

    const sectionCount = capturedSiteData ? capturedSiteData.sections.length : 0;
    statusEl.className = 'ai-url-status success';
    statusEl.innerHTML = `<i class="fas fa-check-circle"></i> Captured! ${sectionCount} sections extracted. Click "Generate Page" to clone.`;

  } catch (err) {
    statusEl.className = 'ai-url-status error';
    statusEl.textContent = 'Failed to capture screenshot. Please try again.';
  }

  fetchBtn.disabled = false;
}

function removeUploadedImage() {
  uploadedImageBase64 = null;
  capturedSiteData = null;
  document.getElementById('ai-file-input').value = '';
  document.getElementById('ai-upload-placeholder').style.display = '';
  document.getElementById('ai-upload-preview').style.display = 'none';
  document.getElementById('ai-upload-zone').classList.remove('has-image');
  // Clear URL input too
  const urlInput = document.getElementById('ai-url-input');
  if (urlInput) urlInput.value = '';
  const urlStatus = document.getElementById('ai-url-status');
  if (urlStatus) { urlStatus.className = 'ai-url-status'; urlStatus.textContent = ''; }
}

function showAIError(msg) {
  const el = document.getElementById('ai-error');
  el.textContent = msg;
  el.classList.add('visible');
}

function setAIStatus(msg) {
  const el = document.getElementById('ai-status');
  if (msg) {
    el.innerHTML = `<div class="spinner" style="width:12px;height:12px;border:2px solid rgba(167,139,250,0.3);border-top-color:#a78bfa;border-radius:50%;animation:spin 0.7s linear infinite;display:inline-block;"></div> ${msg}`;
    el.style.display = 'flex';
  } else {
    el.innerHTML = '';
    el.style.display = 'none';
  }
}

async function generatePage() {
  const prompt = document.getElementById('ai-prompt').value.trim();
  const image = uploadedImageBase64;

  if (!prompt && !image) {
    showAIError('Please describe your page idea or upload a design image.');
    return;
  }

  const btn = document.getElementById('ai-generate-btn');
  const status = document.getElementById('ai-status');
  btn.classList.add('loading');
  btn.disabled = true;
  document.getElementById('ai-error').classList.remove('visible');

  // Show status
  if (image) {
    setAIStatus('Step 1/2: Analyzing your design...');
  } else {
    setAIStatus('Generating page...');
  }

  try {
    const controller = new AbortController();
    const fetchTimeout = setTimeout(() => controller.abort(), 120000); // 2 min timeout

    const res = await fetch('/api/generate-page', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, image, siteData: capturedSiteData }),
      signal: controller.signal,
    });
    clearTimeout(fetchTimeout);

    if (image) setAIStatus('Step 2/2: Building components...');

    const data = await res.json();

    if (data.error) {
      showAIError(data.error);
      btn.classList.remove('loading');
      btn.disabled = false;
      setAIStatus('');
      return;
    }

    if (!data.components || data.components.length === 0) {
      showAIError('AI returned empty components. Please try again with a different prompt or URL.');
      btn.classList.remove('loading');
      btn.disabled = false;
      setAIStatus('');
      return;
    }

    console.log('AI generated', data.components.length, 'components:', data.components.map(c => c.type + ':' + (c.label || '')));

    setAIStatus('Rendering on canvas...');

    // Load components onto canvas
    pushUndo();
    canvasComponents = [];
    idCounter = 0;
    loadAIComponents(data.components);
    renderCanvas();
    saveState();

    // Small delay to show completion
    setTimeout(() => {
      closeAIGenerator();
      setAIStatus('');
      // Reset form
      document.getElementById('ai-prompt').value = '';
      removeUploadedImage();
    }, 300);

  } catch (err) {
    console.error('Generate page error:', err);
    showAIError(err.name === 'AbortError' ? 'Request timed out. Please try again.' : 'Connection error: ' + err.message);
    setAIStatus('');
  }

  btn.classList.remove('loading');
  btn.disabled = false;
}

function loadAIComponents(components) {
  if (!Array.isArray(components)) return;
  components.forEach(comp => {
    assignNewIds(comp);
    // Ensure children arrays are proper for grid/columns/container
    if (comp.type === 'container' && comp.children && !Array.isArray(comp.children)) {
      comp.children = [];
    }
    if (comp.type === 'container' && comp.children) {
      comp.children.forEach(ch => { if (!ch.id) assignNewIds(ch); });
    }
    if ((comp.type === 'columns' || comp.type === 'grid' || comp.type === 'grid3' || comp.type === 'grid4') && comp.children) {
      comp.children.forEach(cell => {
        if (Array.isArray(cell)) {
          cell.forEach(ch => { if (!ch.id) assignNewIds(ch); });
        }
      });
    }
    comp.styles = comp.styles || {};
    canvasComponents.push(comp);
  });
}

// Drag & drop on upload zone
const uploadZone = document.getElementById('ai-upload-zone');
if (uploadZone) {
  uploadZone.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.style.borderColor = '#7c3aed'; });
  uploadZone.addEventListener('dragleave', () => { uploadZone.style.borderColor = ''; });
  uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.style.borderColor = '';
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const input = document.getElementById('ai-file-input');
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      handleImageUpload({ target: input });
    }
  });
}

// ========== HTMLBLOCK INLINE EDITING ==========
let hbActiveComp = null;
let hbActiveEl = null;

function setupHtmlBlockEditing(contentEl, comp) {
  // Get all editable elements inside the htmlblock
  const editableSelectors = 'h1,h2,h3,h4,h5,h6,p,span,a,button,li,td,th,label,img,input';
  const allEls = contentEl.querySelectorAll(editableSelectors);

  allEls.forEach(el => {
    // Skip if element has children that are also editable (pick the deepest)
    // Only make leaf-text elements editable
    el.addEventListener('mouseenter', (e) => {
      e.stopPropagation();
      // Clear previous hover
      contentEl.querySelectorAll('.hb-el-hover').forEach(h => h.classList.remove('hb-el-hover'));
      el.classList.add('hb-el-hover');
    });

    el.addEventListener('mouseleave', () => {
      el.classList.remove('hb-el-hover');
    });

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();

      // Clear previous selection
      contentEl.querySelectorAll('.hb-el-selected').forEach(s => s.classList.remove('hb-el-selected'));
      el.classList.add('hb-el-selected');

      hbActiveComp = comp;
      hbActiveEl = el;

      showHBEditBar(el, comp);
    });
  });
}

function showHBEditBar(el, comp) {
  const bar = document.getElementById('hb-edit-bar');
  const fields = document.getElementById('hb-edit-fields');
  const tag = el.tagName.toLowerCase();
  const isImg = tag === 'img';
  const isInput = tag === 'input';

  let html = '';

  // Element actions bar
  html += `<div style="display:flex;gap:4px;margin-bottom:4px;">
    <button onclick="duplicateHBEl()" style="flex:1;padding:5px 8px;background:#10b981;color:white;border:none;border-radius:4px;font-size:0.72rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fas fa-clone"></i> Duplicate</button>
    <button onclick="deleteHBEl()" style="flex:1;padding:5px 8px;background:#ef4444;color:white;border:none;border-radius:4px;font-size:0.72rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fas fa-trash"></i> Delete</button>
    <button onclick="hideHBEl()" style="flex:1;padding:5px 8px;background:#f59e0b;color:white;border:none;border-radius:4px;font-size:0.72rem;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;"><i class="fas fa-eye-slash"></i> Hide</button>
  </div>`;

  if (isImg) {
    html += `<div><label>Image URL</label>
      <input type="text" value="${el.src || ''}" oninput="updateHBEl('src', this.value)" /></div>`;
    html += `<div><label>Alt Text</label>
      <input type="text" value="${el.alt || ''}" oninput="updateHBEl('alt', this.value)" /></div>`;
  } else if (isInput) {
    html += `<div><label>Placeholder</label>
      <input type="text" value="${el.placeholder || ''}" oninput="updateHBEl('placeholder', this.value)" /></div>`;
    html += `<div><label>Type</label>
      <input type="text" value="${el.type || 'text'}" oninput="updateHBEl('type', this.value)" /></div>`;
  } else {
    html += `<div><label>Text Content</label>
      <textarea oninput="updateHBEl('text', this.value)">${el.textContent || ''}</textarea></div>`;
  }

  // Link href
  if (tag === 'a') {
    html += `<div><label>Link URL</label>
      <input type="text" value="${el.getAttribute('href') || '#'}" oninput="updateHBEl('href', this.value)" /></div>`;
  }

  // Style editing
  const currentStyle = el.style;
  html += `<div style="margin-top:4px;"><label>Styles</label></div>`;

  // Text color + bg color
  html += `<div class="hb-row">
    <div><label>Color</label>
      <div class="hb-color-row">
        <input type="color" value="${rgbToHex(currentStyle.color) || '#000000'}" oninput="updateHBStyle('color', this.value)" />
        <input type="text" value="${currentStyle.color || ''}" oninput="updateHBStyle('color', this.value)" />
      </div>
    </div>
    <div><label>Background</label>
      <div class="hb-color-row">
        <input type="color" value="${rgbToHex(currentStyle.backgroundColor) || '#ffffff'}" oninput="updateHBStyle('backgroundColor', this.value)" />
        <input type="text" value="${currentStyle.backgroundColor || ''}" oninput="updateHBStyle('backgroundColor', this.value)" />
      </div>
    </div>
  </div>`;

  // Font size + weight
  html += `<div class="hb-row">
    <div><label>Font Size</label>
      <input type="text" value="${currentStyle.fontSize || ''}" placeholder="16px" oninput="updateHBStyle('fontSize', this.value)" /></div>
    <div><label>Font Weight</label>
      <input type="text" value="${currentStyle.fontWeight || ''}" placeholder="400/700" oninput="updateHBStyle('fontWeight', this.value)" /></div>
  </div>`;

  // Padding + border radius
  html += `<div class="hb-row">
    <div><label>Padding</label>
      <input type="text" value="${currentStyle.padding || ''}" placeholder="10px" oninput="updateHBStyle('padding', this.value)" /></div>
    <div><label>Border Radius</label>
      <input type="text" value="${currentStyle.borderRadius || ''}" placeholder="8px" oninput="updateHBStyle('borderRadius', this.value)" /></div>
  </div>`;

  // Width + Height for images
  if (isImg) {
    html += `<div class="hb-row">
      <div><label>Width</label>
        <input type="text" value="${currentStyle.width || el.width || ''}" oninput="updateHBStyle('width', this.value)" /></div>
      <div><label>Height</label>
        <input type="text" value="${currentStyle.height || el.height || ''}" oninput="updateHBStyle('height', this.value)" /></div>
    </div>`;
  }

  fields.innerHTML = html;

  // Position the bar near the element
  const rect = el.getBoundingClientRect();
  bar.style.top = Math.max(10, rect.bottom + 8) + 'px';
  bar.style.left = Math.min(rect.left, window.innerWidth - 350) + 'px';
  bar.classList.add('visible');
}

function updateHBEl(prop, value) {
  if (!hbActiveEl || !hbActiveComp) return;

  if (prop === 'text') {
    hbActiveEl.textContent = value;
  } else if (prop === 'src') {
    hbActiveEl.src = value;
  } else if (prop === 'alt') {
    hbActiveEl.alt = value;
  } else if (prop === 'href') {
    hbActiveEl.setAttribute('href', value);
  } else if (prop === 'placeholder') {
    hbActiveEl.placeholder = value;
  } else if (prop === 'type') {
    hbActiveEl.type = value;
  }

  syncHBHtml();
}

function updateHBStyle(prop, value) {
  if (!hbActiveEl || !hbActiveComp) return;
  hbActiveEl.style[prop] = value;
  syncHBHtml();
}

function syncHBHtml() {
  if (!hbActiveComp) return;
  // Get the parent .comp-htmlblock and serialize its innerHTML back to the component
  const wrapper = document.querySelector(`[data-id="${hbActiveComp.id}"]`);
  if (!wrapper) return;
  const contentDiv = wrapper.querySelector('.comp-htmlblock');
  if (!contentDiv) return;

  // Remove editing classes before saving
  contentDiv.querySelectorAll('.hb-el-hover').forEach(h => h.classList.remove('hb-el-hover'));
  contentDiv.querySelectorAll('.hb-el-selected').forEach(s => s.classList.remove('hb-el-selected'));

  hbActiveComp.html = contentDiv.innerHTML;
  saveState();

  // Re-add selected class
  if (hbActiveEl) hbActiveEl.classList.add('hb-el-selected');

  // Update properties panel textarea if visible
  renderProperties();
}

function deleteHBEl() {
  if (!hbActiveEl || !hbActiveComp) return;
  pushUndo();
  hbActiveEl.remove();
  syncHBHtml();
  closeHBEdit();
}

function duplicateHBEl() {
  if (!hbActiveEl || !hbActiveComp) return;
  pushUndo();
  const clone = hbActiveEl.cloneNode(true);
  hbActiveEl.parentNode.insertBefore(clone, hbActiveEl.nextSibling);
  syncHBHtml();
  // Re-render to re-attach events
  renderCanvas();
  saveState();
}

function hideHBEl() {
  if (!hbActiveEl || !hbActiveComp) return;
  pushUndo();
  hbActiveEl.style.display = 'none';
  syncHBHtml();
  closeHBEdit();
}

function closeHBEdit() {
  document.getElementById('hb-edit-bar').classList.remove('visible');
  if (hbActiveEl) hbActiveEl.classList.remove('hb-el-selected');
  hbActiveEl = null;
}

function rgbToHex(rgb) {
  if (!rgb) return '';
  if (rgb.startsWith('#')) return rgb;
  const match = rgb.match(/(\d+)/g);
  if (!match || match.length < 3) return '#000000';
  return '#' + match.slice(0, 3).map(n => parseInt(n).toString(16).padStart(2, '0')).join('');
}

// Close edit bar when clicking outside
document.addEventListener('click', (e) => {
  const bar = document.getElementById('hb-edit-bar');
  if (bar.classList.contains('visible') && !bar.contains(e.target)) {
    const isHBEl = e.target.closest('.comp-htmlblock');
    if (!isHBEl) closeHBEdit();
  }
});

// ========== CAROUSEL ==========
const carouselState = {};

function initCarousel(cid, comp) {
  if (!carouselState[cid]) carouselState[cid] = { index: 0, paused: false };
  const state = carouselState[cid];
  state.index = 0;
  updateCarouselTrack(cid, comp, state.index);

  // Clear old timer
  if (state.timer) { clearInterval(state.timer); state.timer = null; }

  // Autoplay
  if (comp.autoplay) {
    const interval = parseInt(comp.interval) || 3000;
    state.timer = setInterval(() => {
      if (state.paused) return;
      const slides = comp.slides || [];
      if (slides.length <= 1) return;
      const perView = parseInt(comp.slidesPerView) || 1;
      const maxIndex = comp.loop !== false ? slides.length : Math.max(0, slides.length - perView);
      state.index = (state.index + 1) % (comp.loop !== false ? slides.length : maxIndex + 1);
      if (!comp.loop && state.index > maxIndex) state.index = 0;
      updateCarouselTrack(cid, comp, state.index);
    }, interval);
  }

  // Pause on hover
  if (comp.pauseOnHover !== false) {
    const wrapper = document.querySelector(`[data-id="${cid}"]`);
    if (wrapper) {
      const carouselEl = wrapper.querySelector('.comp-carousel');
      if (carouselEl) {
        carouselEl.addEventListener('mouseenter', () => { state.paused = true; });
        carouselEl.addEventListener('mouseleave', () => { state.paused = false; });
      }
    }
  }
}

function moveCarousel(cid, dir) {
  const comp = findComponentById(cid);
  if (!comp) return;
  const slides = comp.slides || [];
  if (slides.length === 0) return;
  const perView = parseInt(comp.slidesPerView) || 1;
  const state = carouselState[cid] || { index: 0 };
  const maxIndex = comp.loop !== false ? slides.length - 1 : Math.max(0, slides.length - perView);

  if (comp.loop !== false) {
    state.index = (state.index + dir + slides.length) % slides.length;
  } else {
    state.index = Math.max(0, Math.min(maxIndex, state.index + dir));
  }

  carouselState[cid] = state;
  updateCarouselTrack(cid, comp, state.index);

  // Reset autoplay timer
  if (comp.autoplay && state.timer) {
    clearInterval(state.timer);
    const interval = parseInt(comp.interval) || 3000;
    state.timer = setInterval(() => {
      if (state.paused) return;
      if (comp.loop !== false) {
        state.index = (state.index + 1) % slides.length;
      } else {
        state.index = state.index >= maxIndex ? 0 : state.index + 1;
      }
      updateCarouselTrack(cid, comp, state.index);
    }, interval);
  }
}

function goToSlide(cid, index) {
  const comp = findComponentById(cid);
  if (!comp) return;
  const state = carouselState[cid] || { index: 0 };
  state.index = index;
  carouselState[cid] = state;
  updateCarouselTrack(cid, comp, index);
}

function updateCarouselTrack(cid, comp, index) {
  const track = document.getElementById('track_' + cid);
  if (!track) return;

  const perView = parseInt(comp.slidesPerView) || 1;
  const effect = comp.effect || 'slide';

  if (effect === 'fade') {
    // Fade effect: hide all, show current
    const slideEls = track.querySelectorAll('.carousel-slide');
    slideEls.forEach((sl, i) => {
      sl.style.opacity = i === index ? '1' : '0';
      sl.style.position = i === 0 ? 'relative' : 'absolute';
      sl.style.top = '0';
      sl.style.left = '0';
      sl.style.transition = 'opacity 0.5s ease';
    });
    track.style.transform = 'none';
    track.style.position = 'relative';
  } else {
    // Slide effect
    const slideWidth = 100 / perView;
    const offset = index * (slideWidth);
    track.style.transform = `translateX(-${offset}%)`;
    // Reset fade styles
    const slideEls = track.querySelectorAll('.carousel-slide');
    slideEls.forEach(sl => {
      sl.style.opacity = '1';
      sl.style.position = '';
    });
  }

  // Update dots
  const dotsContainer = document.getElementById('dots_' + cid);
  if (dotsContainer) {
    dotsContainer.querySelectorAll('.carousel-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
    });
  }
}

// ========== FREE MOVE ==========
let freeMoveState = null;

function startFreeMove(e, compId) {
  e.preventDefault();
  const comp = findComponentById(compId);
  if (!comp) return;
  const wrapperEl = document.querySelector(`[data-id="${compId}"]`);
  if (!wrapperEl) return;

  const canvas = document.getElementById('canvas');
  const canvasRect = canvas.getBoundingClientRect();

  // Select the element being grabbed so its handles/props show.
  if (selectedId !== compId) selectComponent(compId);

  const startLeft = parseInt(wrapperEl.style.left) || 0;
  const startTop = parseInt(wrapperEl.style.top) || 0;

  freeMoveState = {
    compId,
    el: wrapperEl,
    canvas,
    canvasRect,
    startX: e.clientX,
    startY: e.clientY,
    startLeft,
    startTop,
    curLeft: startLeft,
    curTop: startTop,
    w: wrapperEl.offsetWidth,
    h: wrapperEl.offsetHeight,
    // Snapshot the other elements' edges once — they don't move during the drag.
    sibs: siblingEdges(canvas, compId),
    moved: false,
  };

  document.addEventListener('mousemove', onFreeMove);
  document.addEventListener('mouseup', onFreeMoveEnd);
  document.body.style.userSelect = 'none';
}

const SNAP_THRESHOLD = 6; // px within which edges/centers snap and a guide shows

function onFreeMove(e) {
  if (!freeMoveState) return;
  const { el, canvas, startX, startY, startLeft, startTop, w, h, sibs } = freeMoveState;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  // Only start moving (and snapshot undo) once the cursor actually travels.
  if (!freeMoveState.moved) {
    if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    freeMoveState.moved = true;
    pushUndo();
    document.body.style.cursor = 'move';
  }

  let L = Math.max(0, startLeft + dx);
  let T = Math.max(0, startTop + dy);

  // Alignment snapping: compare the dragged element's left/center/right edges
  // to every sibling's, and its top/middle/bottom likewise. Snap to the nearest
  // within the threshold and remember the matched coordinate to draw a guide.
  const guideXs = [], guideYs = [];
  const xEdges = [[0, 'l'], [w / 2, 'c'], [w, 'r']];   // offset from L
  const yEdges = [[0, 't'], [h / 2, 'm'], [h, 'b']];   // offset from T

  let bestX = { diff: SNAP_THRESHOLD + 1, L: null, guide: null };
  let bestY = { diff: SNAP_THRESHOLD + 1, T: null, guide: null };
  for (const s of sibs) {
    for (const se of [s.left, s.cx, s.right]) {
      for (const [off] of xEdges) {
        const diff = Math.abs(L + off - se);
        if (diff <= SNAP_THRESHOLD && diff < bestX.diff) bestX = { diff, L: se - off, guide: se };
      }
    }
    for (const se of [s.top, s.cy, s.bottom]) {
      for (const [off] of yEdges) {
        const diff = Math.abs(T + off - se);
        if (diff <= SNAP_THRESHOLD && diff < bestY.diff) bestY = { diff, T: se - off, guide: se };
      }
    }
  }
  if (bestX.L !== null) { L = Math.max(0, Math.round(bestX.L)); guideXs.push(bestX.guide); }
  if (bestY.T !== null) { T = Math.max(0, Math.round(bestY.T)); guideYs.push(bestY.guide); }

  el.style.left = L + 'px';
  el.style.top = T + 'px';
  freeMoveState.curLeft = L;
  freeMoveState.curTop = T;

  showAlignGuides(canvas, guideXs, guideYs);

  // Show position tooltip
  const tooltip = document.getElementById('resize-tooltip');
  tooltip.textContent = `x: ${L}px  y: ${T}px`;
  tooltip.style.left = (e.clientX + 14) + 'px';
  tooltip.style.top = (e.clientY + 14) + 'px';
  tooltip.classList.add('visible');
}

// Collect the edges/centers of every top-level element except the dragged one.
function siblingEdges(canvas, excludeId) {
  const out = [];
  canvas.querySelectorAll(':scope > .canvas-component').forEach(el => {
    if (el.dataset.id === excludeId) return;
    const l = el.offsetLeft, t = el.offsetTop, wd = el.offsetWidth, ht = el.offsetHeight;
    out.push({ left: l, top: t, right: l + wd, bottom: t + ht, cx: l + wd / 2, cy: t + ht / 2 });
  });
  return out;
}

// Draw pink alignment guides at the given x (vertical) / y (horizontal) coords.
function showAlignGuides(canvas, xs, ys) {
  clearAlignGuides();
  xs.forEach(x => {
    const g = document.createElement('div');
    g.className = 'align-guide align-guide-v';
    g.style.left = x + 'px';
    canvas.appendChild(g);
  });
  ys.forEach(y => {
    const g = document.createElement('div');
    g.className = 'align-guide align-guide-h';
    g.style.top = y + 'px';
    canvas.appendChild(g);
  });
}

function clearAlignGuides() {
  document.querySelectorAll('.align-guide').forEach(el => el.remove());
}

function onFreeMoveEnd(e) {
  if (!freeMoveState) return;
  const { compId, curLeft, curTop, moved } = freeMoveState;
  const comp = findComponentById(compId);
  if (moved && comp) {
    // Persist the snapped position that was applied during the drag.
    comp.styles = comp.styles || {};
    comp.styles.top = curTop + 'px';
    comp.styles.left = curLeft + 'px';
  }

  freeMoveState = null;
  document.removeEventListener('mousemove', onFreeMove);
  document.removeEventListener('mouseup', onFreeMoveEnd);
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
  clearAlignGuides();
  document.getElementById('resize-tooltip').classList.remove('visible');

  // Only re-render / save when an actual move happened; a plain click just selects.
  if (moved) {
    renderCanvas();
    renderProperties();
    saveState();
  }
}

// ========== RESIZE ==========
let resizeState = null;

function startResize(e, compId, direction) {
  e.preventDefault();
  const comp = findComponentById(compId);
  if (!comp) return;

  const wrapperEl = document.querySelector(`[data-id="${compId}"]`);
  if (!wrapperEl) return;

  const rect = wrapperEl.getBoundingClientRect();

  resizeState = {
    compId,
    direction,
    startX: e.clientX,
    startY: e.clientY,
    startW: rect.width,
    startH: rect.height,
    el: wrapperEl,
  };

  // Live resize via style on wrapper — no re-render until done
  document.addEventListener('mousemove', onResizeMove);
  document.addEventListener('mouseup', onResizeEnd);
  document.body.style.cursor =
    direction === 'r' ? 'ew-resize' :
    direction === 'b' ? 'ns-resize' : 'nwse-resize';
  document.body.style.userSelect = 'none';
}

function onResizeMove(e) {
  if (!resizeState) return;
  const { direction, startX, startY, startW, startH, el } = resizeState;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  let newW = startW, newH = startH;

  if (direction === 'r' || direction === 'br') {
    newW = Math.max(60, startW + dx);
    el.style.width = newW + 'px';
    el.style.maxWidth = newW + 'px';
  }
  if (direction === 'b' || direction === 'br') {
    newH = Math.max(30, startH + dy);
    el.style.height = newH + 'px';
  }

  // Show tooltip
  const tooltip = document.getElementById('resize-tooltip');
  tooltip.textContent = `${Math.round(newW)} × ${Math.round(newH)} px`;
  tooltip.style.left = (e.clientX + 14) + 'px';
  tooltip.style.top = (e.clientY + 14) + 'px';
  tooltip.classList.add('visible');
}

function onResizeEnd(e) {
  if (!resizeState) return;
  const { compId, direction, startX, startY, startW, startH } = resizeState;
  const dx = e.clientX - startX;
  const dy = e.clientY - startY;
  const comp = findComponentById(compId);

  if (comp) {
    comp.styles = comp.styles || {};
    if (direction === 'r' || direction === 'br') {
      const newW = Math.max(60, startW + dx);
      comp.styles.width = newW + 'px';
    }
    if (direction === 'b' || direction === 'br') {
      const newH = Math.max(30, startH + dy);
      comp.styles.height = newH + 'px';
    }
  }

  resizeState = null;
  document.removeEventListener('mousemove', onResizeMove);
  document.removeEventListener('mouseup', onResizeEnd);
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
  document.getElementById('resize-tooltip').classList.remove('visible');

  renderCanvas();
  renderProperties();
  saveState();
}

// ========== KEYBOARD SHORTCUTS ==========
document.addEventListener('keydown', (e) => {
  // Don't trigger when typing in inputs/textareas
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

  // Ctrl+Z / Cmd+Z = Undo
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
    e.preventDefault();
    undo();
  }
  // Ctrl+Y / Cmd+Y or Ctrl+Shift+Z = Redo
  if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
    e.preventDefault();
    redo();
  }
  // Delete / Backspace = delete selected component
  if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
    e.preventDefault();
    deleteComponent(selectedId);
  }
  // Ctrl+C = Copy
  if ((e.ctrlKey || e.metaKey) && e.key === 'c' && selectedId) {
    e.preventDefault();
    copyComponent(selectedId);
  }
  // Ctrl+X = Cut
  if ((e.ctrlKey || e.metaKey) && e.key === 'x' && selectedId) {
    e.preventDefault();
    cutComponent(selectedId);
  }
  // Ctrl+V = Paste
  if ((e.ctrlKey || e.metaKey) && e.key === 'v' && clipboard) {
    e.preventDefault();
    pasteComponent();
  }
});

// ========== START ==========
init();
