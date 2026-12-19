(() => {
    const vis = document.getElementById('visArt');
    const cv = document.getElementById('cvArt');
    if (typeof cvLens === 'function') cvLens(cv);
    if (typeof renderVisCover === 'function') renderVisCover(vis);
})();
