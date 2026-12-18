// Google 시트에 계산 기록을 한 줄씩 추가하는 Apps Script 코드입니다.
// 시트의 [확장 프로그램 → Apps Script]에 붙여넣고 웹 앱으로 배포하세요.
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var expr = String(data.expr || "").slice(0, 100);
    var result = String(data.result || "").slice(0, 30);
    // 계산기가 보내는 형식(숫자, + − × ÷ . 공백)만 허용
    if (!/^[0-9+\u2212\u00d7\u00f7. \-]+$/.test(expr) || !/^-?[0-9.]+$/.test(result)) {
      return ContentService.createTextOutput("ignored");
    }
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var row = sheet.getLastRow() + 1;
    // 텍스트 서식으로 기록해서 날짜/수식으로 바뀌지 않게 함
    sheet.getRange(row, 1, 1, 3).setNumberFormat("@")
      .setValues([[Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm:ss"), expr, result]]);
    return ContentService.createTextOutput("ok");
  } catch (err) {
    return ContentService.createTextOutput("error");
  }
}
