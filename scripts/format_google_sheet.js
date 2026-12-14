import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';

const SPREADSHEET_ID = '1tLCMQ3wrDOiOqI21miNWhFq26IlhmOGT9k0h-LMtO6E';
const CREDS_PATH = path.resolve('whatsapp-service', 'google-service-account.json');

async function formatGoogleSheet() {
  console.log('Connecting to Google Sheets API for design upgrade...');
  const credentials = JSON.parse(fs.readFileSync(CREDS_PATH, 'utf8'));
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });

  const sheets = google.sheets({ version: 'v4', auth });
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });

  const requests = [];

  // Column width definitions
  const colWidths = [
    { start: 0, end: 1, width: 165 },  // Timestamp
    { start: 1, end: 2, width: 140 },  // CFO Diary No
    { start: 2, end: 3, width: 120 },  // Receiving No
    { start: 3, end: 4, width: 130 },  // Tracking ID
    { start: 4, end: 5, width: 110 },  // Employee No
    { start: 5, end: 6, width: 280 },  // Subject
    { start: 6, end: 7, width: 130 },  // Main Category
    { start: 7, end: 8, width: 160 },  // Sub Category
    { start: 8, end: 9, width: 190 },  // Received From
    { start: 9, end: 10, width: 120 }, // Mark To
    { start: 10, end: 11, width: 140 },// Net Amount PKR
    { start: 11, end: 12, width: 115 },// Inward Date
    { start: 12, end: 13, width: 120 },// Status
    { start: 13, end: 14, width: 220 },// Remarks
    { start: 14, end: 15, width: 100 },// Record ID
    { start: 15, end: 16, width: 160 },// Handover Person
    { start: 16, end: 17, width: 220 },// File Purpose
    { start: 17, end: 18, width: 120 },// Reg Date
    { start: 18, end: 19, width: 120 },// Print Date
    { start: 19, end: 20, width: 130 },// Additional Mark To
    { start: 20, end: 21, width: 140 },// Gross Amount
    { start: 21, end: 22, width: 130 },// Deduction
    { start: 22, end: 30, width: 120 } // Budget Code, Voucher, etc.
  ];

  const activityColWidths = [
    { start: 0, end: 1, width: 165 },   // Timestamp (PKT)
    { start: 1, end: 2, width: 115 },   // Action
    { start: 2, end: 3, width: 150 },   // User Name
    { start: 3, end: 4, width: 130 },   // User Role
    { start: 4, end: 5, width: 145 },   // CFO Diary No
    { start: 5, end: 6, width: 120 },   // Receiving No
    { start: 6, end: 7, width: 130 },   // Tracking ID
    { start: 7, end: 8, width: 110 },   // Employee No
    { start: 8, end: 9, width: 280 },   // Subject
    { start: 9, end: 10, width: 130 },  // Main Category
    { start: 10, end: 11, width: 160 }, // Sub Category
    { start: 11, end: 12, width: 190 }, // Received From / Party Name
    { start: 12, end: 13, width: 135 }, // Current Section (Mark To)
    { start: 13, end: 14, width: 135 }, // Additional Mark To
    { start: 14, end: 15, width: 135 }, // Net Amount
    { start: 15, end: 16, width: 135 }, // Gross Amount
    { start: 16, end: 17, width: 130 }, // Deduction
    { start: 17, end: 22, width: 120 }, // Dates
    { start: 22, end: 23, width: 130 }, // Status
    { start: 23, end: 24, width: 220 }, // Remarks
    { start: 24, end: 26, width: 180 }, // Handover, File Purpose
    { start: 26, end: 37, width: 130 }, // Budget/DDO/Voucher/Vehicle/Record ID
    { start: 37, end: 38, width: 150 }, // Session ID
    { start: 38, end: 39, width: 320 }  // Details (JSON)
  ];

  for (const sheet of meta.data.sheets) {
    const sheetId = sheet.properties.sheetId;
    const title = sheet.properties.title;
    const isActivityLog = title === 'Activity_Log';
    const colCount = isActivityLog ? 39 : 30;
    const activeWidths = isActivityLog ? activityColWidths : colWidths;

    // Header & tab color scheme per category group
    let headerColor = { red: 0.08, green: 0.12, blue: 0.2 }; // Slate Master
    if (isActivityLog) {
      headerColor = { red: 0.29, green: 0.18, blue: 0.55 }; // Royal Indigo
    } else if (title.startsWith('Contractor')) {
      headerColor = { red: 0.12, green: 0.26, blue: 0.58 }; // Navy Blue
    } else if (title.startsWith('Employee')) {
      headerColor = { red: 0.04, green: 0.42, blue: 0.3 }; // Emerald Green
    } else if (title.includes('POL')) {
      headerColor = { red: 0.52, green: 0.25, blue: 0.06 }; // Dark Amber
    }

    // 1. Freeze Row 1 & set Tab Color
    requests.push({
      updateSheetProperties: {
        properties: {
          sheetId,
          tabColor: headerColor,
          gridProperties: {
            frozenRowCount: 1
          }
        },
        fields: 'tabColor,gridProperties.frozenRowCount'
      }
    });

    // 2. Format Header Row (Row 1): Background color, bold white text, vertical center
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: colCount
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: headerColor,
            textFormat: {
              foregroundColor: { red: 1, green: 1, blue: 1 },
              bold: true,
              fontSize: 10
            },
            horizontalAlignment: 'CENTER',
            verticalAlignment: 'MIDDLE',
            wrapStrategy: 'WRAP'
          }
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,wrapStrategy)'
      }
    });

    // Row Height for Header
    requests.push({
      updateDimensionProperties: {
        range: {
          sheetId,
          dimension: 'ROWS',
          startIndex: 0,
          endIndex: 1
        },
        properties: {
          pixelSize: 42
        },
        fields: 'pixelSize'
      }
    });

    // 3. Format Data Rows: Font size 10, vertical alignment middle
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: colCount
        },
        cell: {
          userEnteredFormat: {
            textFormat: {
              fontSize: 10
            },
            verticalAlignment: 'MIDDLE'
          }
        },
        fields: 'userEnteredFormat(textFormat.fontSize,verticalAlignment)'
      }
    });

    // 3b. Add alternating row banding (zebra striping) if not already banded
    const hasBanding = Array.isArray(sheet.bandedRanges) && sheet.bandedRanges.length > 0;
    if (!hasBanding) {
      requests.push({
        addBanding: {
          bandedRange: {
            range: {
              sheetId,
              startRowIndex: 1,
              startColumnIndex: 0,
              endColumnIndex: colCount
            },
            rowProperties: {
              firstBandColor: { red: 1, green: 1, blue: 1 },
              secondBandColor: { red: 0.96, green: 0.97, blue: 0.99 }
            }
          }
        }
      });
    }

    // 3c. Enable Filter bar on Row 1
    requests.push({
      setBasicFilter: {
        filter: {
          range: {
            sheetId,
            startRowIndex: 0,
            startColumnIndex: 0,
            endColumnIndex: colCount
          }
        }
      }
    });

    // 4. Set professional column widths
    for (const cw of activeWidths) {
      requests.push({
        updateDimensionProperties: {
          range: {
            sheetId,
            dimension: 'COLUMNS',
            startIndex: cw.start,
            endIndex: cw.end
          },
          properties: {
            pixelSize: cw.width
          },
          fields: 'pixelSize'
        }
      });
    }

    // 5. Currency formatting for Net Amount, Gross Amount, Deduction
    const amountCols = isActivityLog ? [14, 15, 16] : [10, 20, 21];
    for (const cIdx of amountCols) {
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 1,
            startColumnIndex: cIdx,
            endColumnIndex: cIdx + 1
          },
          cell: {
            userEnteredFormat: {
              numberFormat: {
                type: 'NUMBER',
                pattern: '#,##0'
              },
              horizontalAlignment: 'RIGHT'
            }
          },
          fields: 'userEnteredFormat(numberFormat,horizontalAlignment)'
        }
      });
    }

    // 6. Center alignment for IDs, Actions, and Dates
    const centerCols = isActivityLog
      ? [0, 1, 3, 4, 5, 6, 7, 17, 18, 19, 20, 21, 22]
      : [0, 1, 2, 3, 4, 11, 12, 17, 18];
    for (const cIdx of centerCols) {
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 1,
            startColumnIndex: cIdx,
            endColumnIndex: cIdx + 1
          },
          cell: {
            userEnteredFormat: {
              horizontalAlignment: 'CENTER'
            }
          },
          fields: 'userEnteredFormat(horizontalAlignment)'
        }
      });
    }
  }

  console.log(`Executing design update with ${requests.length} formatting actions...`);
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    resource: { requests }
  });

  console.log('✨ Google Sheet design formatting completed successfully!');
}

formatGoogleSheet().catch(console.error);
