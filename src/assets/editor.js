import cytoscape from 'cytoscape';
import './editor.css';

const KINDS = {
	btype: { label: 'B-type' },
	bobject: { label: 'B-object' },
	brelation: { label: 'B-relation' },
	literal: { label: 'literal' },
};

const cy = cytoscape({
	container: document.getElementById('cy'),
	elements: [],
	boxSelectionEnabled: true,
	style: [
		{
			selector: 'node',
			style: {
				'label': 'data(label)',
				'text-valign': 'center',
				'text-halign': 'center',
				'font-size': 12,
				'shape': 'round-rectangle',
				'width': 'label',
				'height': 'label',
				'padding': '10px',
				'background-color': '#E0F7FA',
				'border-width': 1,
				'border-color': '#90A4AE',
			},
		},
		{ selector: 'node[kind = "btype"]', style: { 'background-color': '#FFF9C4' } },
		{ selector: 'node[kind = "bobject"]', style: { 'background-color': '#C8E6C9' } },
		{ selector: 'node[kind = "brelation"]', style: { 'background-color': '#F8BBD0', 'shape': 'diamond', 'padding': '16px' } },
		{ selector: 'node[kind = "literal"]', style: { 'background-color': '#EEEEEE', 'shape': 'ellipse' } },
		{
			selector: 'edge',
			style: {
				'label': 'data(label)',
				'font-size': 10,
				'curve-style': 'bezier',
				'target-arrow-shape': 'triangle',
				'line-color': '#90A4AE',
				'target-arrow-color': '#90A4AE',
				'text-background-color': '#fafafa',
				'text-background-opacity': 1,
				'text-rotation': 'autorotate',
				'width': 1.5,
			},
		},
		{ selector: ':selected', style: { 'border-width': 3, 'border-color': '#1976D2', 'line-color': '#1976D2', 'target-arrow-color': '#1976D2' } },
		{ selector: '.connect-source', style: { 'border-width': 3, 'border-color': '#E65100' } },
	],
});

let counter = 0;
const nextId = (prefix) => `${prefix}${++counter}`;

function addNode(kind, position) {
	return cy.add({
		group: 'nodes',
		data: { id: nextId('n'), kind, label: KINDS[kind].label },
		position,
	});
}

// --- Palette: drag & drop, or click to add at the centre of the viewport ---
const canvas = cy.container();

document.querySelectorAll('.palette-item').forEach((item) => {
	item.addEventListener('dragstart', (e) => {
		e.dataTransfer.setData('text/plain', item.dataset.kind);
		e.dataTransfer.effectAllowed = 'copy';
	});
	item.addEventListener('click', () => {
		const ext = cy.extent();
		addNode(item.dataset.kind, { x: (ext.x1 + ext.x2) / 2, y: (ext.y1 + ext.y2) / 2 });
	});
});

canvas.addEventListener('dragover', (e) => e.preventDefault());
canvas.addEventListener('drop', (e) => {
	e.preventDefault();
	const kind = e.dataTransfer.getData('text/plain');
	if (!KINDS[kind]) return;
	const rect = canvas.getBoundingClientRect();
	const pan = cy.pan();
	const zoom = cy.zoom();
	addNode(kind, {
		x: (e.clientX - rect.left - pan.x) / zoom,
		y: (e.clientY - rect.top - pan.y) / zoom,
	});
});

// --- Tools ---
let tool = 'select';
let source = null;

function setTool(name) {
	tool = name;
	clearSource();
	document.getElementById('tool-select').classList.toggle('active', name === 'select');
	document.getElementById('tool-connect').classList.toggle('active', name === 'connect');
}

function clearSource() {
	source?.removeClass('connect-source');
	source = null;
}

document.getElementById('tool-select').addEventListener('click', () => setTool('select'));
document.getElementById('tool-connect').addEventListener('click', () => setTool('connect'));
document.getElementById('fit').addEventListener('click', () => cy.fit(undefined, 30));
document.getElementById('delete').addEventListener('click', () => cy.elements(':selected').remove());
document.getElementById('clear').addEventListener('click', () => {
	if (cy.elements().length && confirm('Remove everything from the canvas?')) cy.elements().remove();
});

cy.on('tap', 'node', (e) => {
	if (tool !== 'connect') return;
	const node = e.target;
	if (!source) {
		source = node;
		node.addClass('connect-source');
		return;
	}
	cy.add({
		group: 'edges',
		data: { id: nextId('e'), source: source.id(), target: node.id(), label: '' },
	});
	clearSource();
});

cy.on('tap', (e) => {
	if (e.target === cy) clearSource();
});

// --- Rename on double-click ---
cy.on('dbltap', 'node, edge', (e) => {
	const value = prompt('Label:', e.target.data('label') ?? '');
	if (value !== null) e.target.data('label', value);
});

// --- Keyboard ---
document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape') setTool('select');
	if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLInputElement)) {
		cy.elements(':selected').remove();
	}
});

window.cy = cy;
