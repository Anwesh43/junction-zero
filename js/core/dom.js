// Shortcuts for working with the HTML elements declared in index.html.

export const byId = (id) => document.getElementById(id);

export const showElement = (id) => byId(id).classList.remove('hide');
export const hideElement = (id) => byId(id).classList.add('hide');
export const isElementHidden = (id) => byId(id).classList.contains('hide');
