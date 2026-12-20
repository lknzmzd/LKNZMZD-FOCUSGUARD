const paths={
 overview:'M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1ZM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1v-5a1 1 0 0 1 1-1Z',
 activity:'M2 12h5l3-9 4.5 18 3-9H22',
 blocklist:'M12 2 3.8 5v6.2C3.8 16 7 19.8 12 22c5-2.2 8.2-6 8.2-10.8V5ZM8.7 11.6h6.6',
 shield:'M12 2 3.8 5v6.2C3.8 16 7 19.8 12 22c5-2.2 8.2-6 8.2-10.8V5ZM8.4 11.7l2.5 2.5 4.9-5',
 schedule:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7.5 3v4M16.5 3v4M3 10h18',
 reports:'M4.5 20V10m7.5 10V4m7.5 16v-7',
 settings:'M9.6 2h4.8l.6 2.5 1.8 1.1 2.5-.7 2.4 4.2-1.9 1.8v2.2l1.9 1.8-2.4 4.2-2.5-.7-1.8 1.1-.6 2.5H9.6L9 19.5l-1.8-1.1-2.5.7-2.4-4.2 1.9-1.8v-2.2L2.3 9.1l2.4-4.2 2.5.7L9 4.5ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 12 3.3-3.3M18 8l2-2',
 clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 6.8v5.5l3.6 2.3',
 target:'M21.6 12a9.6 9.6 0 1 1-19.2 0 9.6 9.6 0 1 1 19.2 0M17.3 12a5.3 5.3 0 1 1-10.6 0 5.3 5.3 0 1 1 10.6 0M12 11.6v.8',
 trend:'m3 17 6.5-6.5 4 4 7.5-8M15 6.5h6v6',
 down:'m6 9 6 6 6-6',right:'M5 12h14m-6-6 6 6-6 6',play:'M6 4.8a1.2 1.2 0 0 1 1.9-1L20 11a1.2 1.2 0 0 1 0 2L7.9 20.2a1.2 1.2 0 0 1-1.9-1Z',
 pause:'M7 5h2v14H7ZM15 5h2v14h-2Z',stop:'M5 5h14v14H5Z',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 1 1 10 0v3M12 14v3',
 info:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M12 11v5m0-9v.5',
 close:'m6 6 12 12M6 18 18 6',plus:'M4 12h16M12 4v16',check:'m4 12 5 5L20 6',
 download:'M4 16v3q0 2 2 2h12q2 0 2-2v-3M12 3v12m-5-5 5 5 5-5',
 expand:'M14 4h6v6m0-6L10 14m0-10H5a1 1 0 0 0-1 1v14q0 1 1 1h14q1 0 1-1v-5',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 menu:'M3 6h18M3 12h18M3 18h18',
 trash:'M3 6h18M9 6V3h6v3m-10 0 1 14h12l1-14m-9 4v6m4-6v6',
 reset:'M3 4v6h6M3.3 10a9 9 0 1 1 .8 6',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 globe:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M2.5 12h19M12 2.5Q3 12 12 21.5 21 12 12 2.5'
};
export function icon(name,n=20) {
  return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="${['play','stop','pause'].includes(name)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
// Embedded marks keep reports from requesting favicons for private browsing activity.
const marks={
 'github.com':'<circle cx="12" cy="12" r="11.6" fill="#17181e"/><path fill="#fff" d="M8 21v-2c-2 .4-2.7-.5-3.2-1.5-.4-.8-1.3-1.1-1-1.4 1.1-.1 1.7.7 2.1 1.2.6.7 1.2.8 2.2.5.1-.8.4-1.3.8-1.6C5.7 15.9 4 14.3 4 11a5 5 0 0 1 1.5-3.6Q5 6 5.6 4.1q1.5-.2 4 1.4a11 11 0 0 1 4.8 0q2.5-1.6 4-1.4.6 1.9.1 3.3A5 5 0 0 1 20 11q0 4.6-5 5.2c.7.6 1 1.2 1 2.4V22l-4 1-4-1Z"/>',
 'figma.com':'<rect width="24" height="24" rx="6" fill="#19191d"/><path d="M12 2.25H9a3.25 3.25 0 0 0 0 6.5h3" fill="#ff5631"/><path d="M12 2.25h3.25a3.25 3.25 0 0 1 0 6.5H12" fill="#ff887c"/><path d="M12 8.75H9a3.25 3.25 0 0 0 0 6.5h3" fill="#a259ff"/><circle cx="15.25" cy="12" r="3.25" fill="#1bc8ff"/><path d="M12 15.25H9A3.25 3.25 0 1 0 12 18.5" fill="#0acf83"/>',
 'docs.google.com':'<path d="M3 3Q3 1 5 1h9l7 7v13q0 2-2 2H5q-2 0-2-2Z" fill="#4285f4"/><path d="M14 1v7h7" fill="#b9d8ff"/><path stroke="white" stroke-width="1.4" d="M7 12h10M7 15h10M7 18h7"/>',
 'youtube.com':'<rect x=".3" y="3.6" width="23.4" height="16.8" rx="5" fill="red"/><path d="m10 8 7 4-7 4" fill="white"/>',
 'notion.so':'<path d="M2 2.3 18 1l4 4v16.4l-16 1.3-4-4Z" fill="#fff" stroke="#18181c" stroke-width="1.6"/><path d="m2 2 4 4v16l-4-3Z"/><path d="m6 6 16-1" stroke="#18181c" stroke-width="1.5"/><path d="M8 8h4l5 7V9h-1V7.5h4V9h-1v10h-2l-6-8v7h1v1.5H8V18h1V9.5H8Z"/>',
 'reddit.com':'<circle cx="12" cy="12" r="12" fill="#ff5314"/><ellipse cx="12" cy="14" rx="8" ry="5.4" fill="white"/><path d="m12 9 1.5-5 4 1" stroke="white" fill="none" stroke-width="1.4"/><circle cx="18" cy="5" r="1.7" fill="white"/><g fill="#ff5314"><circle cx="9" cy="13" r="1.3"/><circle cx="15" cy="13" r="1.3"/></g><path d="M9 16q3 2 6 0" fill="none" stroke="#ff5314"/>',
 'x.com':'<rect width="24" height="24" rx="6"/><path d="M5 5h4l10 14h-4Zm14 0L5 19" fill="none" stroke="white" stroke-width="1.5"/>',
 'instagram.com':'<rect width="24" height="24" rx="7" fill="#e74379"/><g fill="none" stroke="white" stroke-width="1.8"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="4"/></g><circle cx="17" cy="7" r="1" fill="white"/>',
 'tiktok.com':'<rect width="24" height="24" rx="6"/><path d="M12 5v10a3.5 3.5 0 1 1-3-3.5M12 4q.8 5 6 5" stroke="#fff" stroke-width="3" fill="none"/>'
};
export function mark(name) {
  const logo=Object.hasOwn(marks,name) && marks[name];
  return logo?`<svg class="mark" viewBox="0 0 24 24" aria-hidden="true">${logo}</svg>`:`<span class="mark letter">${/^[a-z0-9]/.test(name)?name[0].toUpperCase():icon('globe',16)}</span>`;
}
