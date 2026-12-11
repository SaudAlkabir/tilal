const paths={
 play:'M6 3v18l15-9Z',plus:'M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7Z',
 world:'M4 7 12 3l8 4v10l-8 4-8-4z M4 7l8 4 8-4M12 11v10M8 5l8 4',
 map:'m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q8 8 0 16',
 muted:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 gear:'M9 4l1-2h4l1 2 2 1 2-.4 2.1 3.6L20 10v4l1.1 1.8-2.1 3.6L17 19l-2 1-1 2h-4l-1-2-2-1-2 .4-2.1-3.6L4 14v-4L2.9 8.2 5 4.6 7 5z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 close:'M5 5l14 14M19 5 5 19',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 6-6 14 0 20 6-6 6-14 0-20',
 bag:'M5 21h14c1 0 2-1 2-2V9a5 5 0 0 0-5-5H8a5 5 0 0 0-5 5v10c0 1 1 2 2 2M9 4V2h6v2M7 20v-7h10v7M9 9h6',
 pause:'M5 3h5v18H5ZM14 3h5v18h-5Z',
 dl:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
 upload:'M12 15V3m-5 5 5-5 5 5M3 16v5h18v-5',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 home:'M2 11l10-8 10 8M5 9v12h5v-7h4v7h5V9',
 dice:'M4 3h16v18H4zM8 7h1m6 0h1m-5 5h1m-4 5h1m6 0h1',
 up:'M12 21V3l-8 8M12 3l8 8',down:'M12 3v18l-8-8m8 8 8-8',
 dig:'M4 19 16 7M6 3q11-1 15 15L14 9Z',
 fly:'m2 12 20-9-7 18-4-7-9-2Zm9 2L22 3',
 star:'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
}
export function icon(id){
 if(!id)return ''
 const filled=['play','pause','plus','star'].includes(id)
 return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(filled?.7:2.1)+'" stroke-linejoin="round" stroke-linecap="round"/></svg>'
}
