// our_memory_drive.js
// SHARED GLOBAL GAZEBO SHORTCUT: OUR MEMORY DRIVE
// Single source of truth across all 8 Our Little Universe Gazebos

export const OUR_MEMORY_DRIVE_URL =
  'https://drive.google.com/drive/folders/1w254GfZ1Lq2HuWAEtZIdzpZaCbiKx0C7?usp=sharing';

export const OUR_MEMORY_DRIVE_LABEL = 'Our Memory Drive';

export const GAZEBO_MEMORY_DRIVE_TARGETS = [
  {
    universeKey: 'nyanya',
    universeLabel: 'KIDULT',
    dockId: 'kgazebo-quick-actions',
    buttonClass: 'btn-kgazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: true,
    selfTooltip: false
  },
  {
    universeKey: 'lala',
    universeLabel: 'TO YOU',
    dockId: 'tgazebo-quick-actions',
    buttonClass: 'btn-tgazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: true,
    selfTooltip: false
  },
  {
    universeKey: 'lele',
    universeLabel: 'SHADOW',
    dockId: 'sgazebo-quick-actions',
    buttonClass: 'btn-sgazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: false,
    selfTooltip: false
  },
  {
    universeKey: 'abil',
    universeLabel: 'PINWHEEL',
    dockId: 'pinwheel-gazebo-quick-actions',
    buttonClass: 'btn-pinwheel-gazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: false,
    selfTooltip: false
  },
  {
    universeKey: 'akhira',
    universeLabel: 'YAWN',
    dockId: 'ygazebo-quick-actions',
    buttonClass: 'btn-ygazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: false,
    selfTooltip: true
  },
  {
    universeKey: 'ela',
    universeLabel: 'US AGAIN',
    dockId: 'egazebo-quick-actions',
    buttonClass: 'btn-egazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: false,
    selfTooltip: true
  },
  {
    universeKey: 'ruben',
    universeLabel: 'ASH',
    dockId: 'ash-gazebo-quick-actions',
    buttonClass: 'btn-agazebo-circle-action',
    iconClass: 'circle-action-icon',
    lightSurface: false,
    selfTooltip: true
  },
  {
    universeKey: 'royan',
    universeLabel: 'HOT',
    dockId: 'hgazebo-quick-actions',
    buttonClass: 'btn-hgazebo-circle-action',
    iconClass: 'hgazebo-circle-icon',
    lightSurface: false,
    selfTooltip: false
  }
];

function createCloudGallerySvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  // Soft cloud outline representing shared Drive memory vault
  const cloud = document.createElementNS(ns, 'path');
  cloud.setAttribute('d', 'M6.5 19h11a4 4 0 0 0 .9-7.9A5.5 5.5 0 0 0 7.7 9.4 4.2 4.2 0 0 0 6.5 19Z');
  svg.appendChild(cloud);

  // Subtle mountain + sun memory motif inside cloud
  const ridge = document.createElementNS(ns, 'path');
  ridge.setAttribute('d', 'M8.5 16.2l2.3-2.4 1.8 1.7 1.6-1.9 2.1 2.6');
  svg.appendChild(ridge);

  const sun = document.createElementNS(ns, 'circle');
  sun.setAttribute('cx', '14.8');
  sun.setAttribute('cy', '11.4');
  sun.setAttribute('r', '0.9');
  sun.setAttribute('fill', 'currentColor');
  sun.setAttribute('stroke', 'none');
  svg.appendChild(sun);

  return svg;
}

export function createOurMemoryDriveLink(target) {
  const link = document.createElement('a');
  link.href = OUR_MEMORY_DRIVE_URL;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  const classes = [target.buttonClass, 'olu-memory-drive-link'];
  if (target.lightSurface) classes.push('olu-memory-drive-link--light');
  link.className = classes.join(' ');
  link.id = `btn-${target.universeKey}-gazebo-memory-drive`;

  link.setAttribute('data-tooltip', OUR_MEMORY_DRIVE_LABEL);
  link.setAttribute('title', OUR_MEMORY_DRIVE_LABEL);
  link.setAttribute('aria-label', OUR_MEMORY_DRIVE_LABEL);
  link.setAttribute('data-olu-memory-drive', '1');
  link.setAttribute('data-universe', target.universeKey);
  if (target.selfTooltip) {
    link.setAttribute('data-olu-tooltip', 'up');
  }

  const iconWrap = document.createElement('span');
  iconWrap.className = target.iconClass || 'circle-action-icon';
  iconWrap.setAttribute('aria-hidden', 'true');
  iconWrap.appendChild(createCloudGallerySvg());
  link.appendChild(iconWrap);

  return link;
}

export function initOurMemoryDriveShortcuts(rootDoc = typeof document !== 'undefined' ? document : null) {
  if (!rootDoc) return [];
  const mounted = [];

  for (const target of GAZEBO_MEMORY_DRIVE_TARGETS) {
    const dock = rootDoc.getElementById(target.dockId);
    if (!dock) continue;

    let link = dock.querySelector('[data-olu-memory-drive="1"]');
    if (!link) {
      link = createOurMemoryDriveLink(target);
      dock.appendChild(link);
    } else {
      link.href = OUR_MEMORY_DRIVE_URL;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    mounted.push({ universeKey: target.universeKey, dockId: target.dockId, element: link });
  }

  return mounted;
}
