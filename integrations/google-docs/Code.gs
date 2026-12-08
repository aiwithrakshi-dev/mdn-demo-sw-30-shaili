/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

function onOpen() {
  DocumentApp.getUi()
    .createMenu('Shaili Voice')
    .addItem('Open Brand Voice Sidebar', 'showShailiSidebar')
    .addToUi();
}

function showShailiSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('Shaili · Brand Voice');
  DocumentApp.getUi().showSidebar(html);
}

function rewriteSelection(apiBase, apiKey, brandId, channel) {
  var doc = DocumentApp.getActiveDocument();
  var sel = doc.getSelection();
  var text = sel ? sel.getRangeElements().map(function(e){ return e.getElement().asText().getText(); }).join('\n') : doc.getBody().getText();
  var resp = UrlFetchApp.fetch(apiBase + '/api/v1/rewrite', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + apiKey },
    payload: JSON.stringify({ brandId: Number(brandId), channel: channel, text: text, variantCount: 1 })
  });
  return JSON.parse(resp.getContentText());
}
