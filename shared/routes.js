export function parseRoute(hash = '') {
  const [page,id] = hash.replace(/^#/,'').split('/');
  if (page==='strategies') return {page,id:id||''};
  if (page==='checklist') return {page,id:''};
  return {page:'scenarios',id:page==='scenarios'&&id==='reference'?'reference':''};
}
