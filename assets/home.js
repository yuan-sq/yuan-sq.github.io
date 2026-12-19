(() => {
    const vis = document.getElementById('visArt');
    const cv = document.getElementById('cvArt');
    if (typeof cvLens === 'function') cvLens(cv);
    if (typeof renderVisCover === 'function') renderVisCover(vis);
    if (typeof atlasArt === 'function') {
        document.querySelectorAll('[data-conference]').forEach(canvas => {
            atlasArt(canvas, canvas.dataset.conference, { card: true });
        });
    }
    if (typeof aclArt === 'function') {
        aclArt(document.getElementById('aclArt'), 'acl', { card: true });
    }
})();
