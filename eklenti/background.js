var BASE='https://aethrion.dev/';
var ITEMS=[['ask','AETHRION\'a sor'],['summarize','AETHRION ile özetle'],['translate','AETHRION ile çevir'],['explain','AETHRION ile açıkla']];
chrome.runtime.onInstalled.addListener(function(){chrome.contextMenus.removeAll(function(){ITEMS.forEach(function(i){chrome.contextMenus.create({id:i[0],title:i[1],contexts:['selection']})})})});
chrome.contextMenus.onClicked.addListener(function(info){var t=(info.selectionText||'').slice(0,6000);if(!t)return;chrome.tabs.create({url:BASE+'?mode='+encodeURIComponent(info.menuItemId)+'&ask='+encodeURIComponent(t)})});
