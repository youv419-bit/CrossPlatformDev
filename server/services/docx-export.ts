import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx';
import { PDPAuditResults } from '@shared/schema';

export async function generatePDPAuditDocx(auditResults: PDPAuditResults): Promise<Buffer> {
  console.log('Generating PDP audit Word document...');
  
  try {
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          // Title
          new Paragraph({
            text: "Product Detail Page (PDP) Audit Report",
            heading: HeadingLevel.TITLE,
            spacing: { after: 400 }
          }),
          
          // Website Information
          new Paragraph({
            children: [
              new TextRun({ text: "Website: ", bold: true }),
              new TextRun({ text: auditResults.websiteUrl })
            ],
            spacing: { after: 200 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({ text: "Overall Score: ", bold: true }),
              new TextRun({ 
                text: `${auditResults.overallScore}%`,
                color: auditResults.overallScore >= 80 ? "00AA00" : 
                       auditResults.overallScore >= 60 ? "FF8800" : "AA0000",
                bold: true
              })
            ],
            spacing: { after: 200 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({ text: "Audit Date: ", bold: true }),
              new TextRun({ text: new Date(auditResults.createdAt).toLocaleDateString() })
            ],
            spacing: { after: 400 }
          }),
          
          // Business Context
          ...(auditResults.businessContext ? [
            new Paragraph({
              text: "Business Context",
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 400, after: 200 }
            }),
            new Paragraph({
              text: auditResults.businessContext,
              spacing: { after: 400 }
            })
          ] : []),
          
          // Executive Summary
          new Paragraph({
            text: "Executive Summary",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 400, after: 200 }
          }),
          
          new Paragraph({
            text: auditResults.executiveSummary,
            spacing: { after: 400 }
          }),
          
          // Top Priority Issues
          ...(auditResults.topIssues.length > 0 ? [
            new Paragraph({
              text: "Top Priority Issues",
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 400, after: 200 }
            }),
            
            ...auditResults.topIssues.flatMap((issue, index) => [
              new Paragraph({
                children: [
                  new TextRun({ 
                    text: `${index + 1}. ${issue.criterion}`,
                    bold: true,
                    color: issue.impact === 'high' ? "CC0000" : 
                           issue.impact === 'medium' ? "FF8800" : "666666"
                  }),
                  new TextRun({ 
                    text: ` (${issue.impact.toUpperCase()} impact)`,
                    color: issue.impact === 'high' ? "CC0000" : 
                           issue.impact === 'medium' ? "FF8800" : "666666"
                  })
                ],
                spacing: { before: 200, after: 100 }
              }),
              
              new Paragraph({
                text: issue.description,
                indent: { left: 720 },
                spacing: { after: 100 }
              }),
              
              new Paragraph({
                children: [
                  new TextRun({ text: "Recommendation: ", bold: true, color: "006600" }),
                  new TextRun({ text: issue.recommendation, color: "006600" })
                ],
                indent: { left: 720 },
                spacing: { after: 200 }
              })
            ])
          ] : []),
          
          // Page Analysis Details
          ...auditResults.pages.flatMap((pageAnalysis, pageIndex) => [
            new Paragraph({
              text: `${pageAnalysis.pageType.toUpperCase()} PAGE ANALYSIS`,
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 600, after: 200 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({ text: "Page URL: ", bold: true }),
                new TextRun({ text: pageAnalysis.pageUrl })
              ],
              spacing: { after: 100 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({ text: "Page Title: ", bold: true }),
                new TextRun({ text: pageAnalysis.pageTitle })
              ],
              spacing: { after: 100 }
            }),
            
            new Paragraph({
              children: [
                new TextRun({ text: "Page Score: ", bold: true }),
                new TextRun({ 
                  text: `${pageAnalysis.pageScore}%`,
                  color: pageAnalysis.pageScore >= 80 ? "00AA00" : 
                         pageAnalysis.pageScore >= 60 ? "FF8800" : "AA0000",
                  bold: true
                })
              ],
              spacing: { after: 300 }
            }),
            
            // PDP Criteria Table
            new Paragraph({
              text: "PDP Criteria Results:",
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 300, after: 200 }
            }),
            
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                // Header row
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Criterion", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Status", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Score", bold: true })] })] }),
                    new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Weight", bold: true })] })] })
                  ]
                }),
                
                // Criteria rows
                ...pageAnalysis.criteria.map(criterion => 
                  new TableRow({
                    children: [
                      new TableCell({ 
                        children: [new Paragraph({ text: criterion.name })]
                      }),
                      new TableCell({ 
                        children: [new Paragraph({ 
                          children: [new TextRun({ 
                            text: criterion.status.toUpperCase(),
                            color: criterion.status === 'pass' ? "00AA00" : 
                                   criterion.status === 'partial' ? "FF8800" : "AA0000",
                            bold: true
                          })]
                        })]
                      }),
                      new TableCell({ 
                        children: [new Paragraph({ text: `${criterion.score}%` })]
                      }),
                      new TableCell({ 
                        children: [new Paragraph({ text: criterion.weight.toString() })]
                      })
                    ]
                  })
                )
              ]
            }),
            
            // Detailed criterion analysis
            new Paragraph({
              text: "Detailed Analysis:",
              heading: HeadingLevel.HEADING_3,
              spacing: { before: 400, after: 200 }
            }),
            
            ...pageAnalysis.criteria.flatMap(criterion => [
              new Paragraph({
                children: [
                  new TextRun({ 
                    text: `${criterion.name} (${criterion.status.toUpperCase()})`,
                    bold: true,
                    color: criterion.status === 'pass' ? "00AA00" : 
                           criterion.status === 'partial' ? "FF8800" : "AA0000"
                  })
                ],
                spacing: { before: 300, after: 100 }
              }),
              
              new Paragraph({
                children: [
                  new TextRun({ text: "Description: ", bold: true }),
                  new TextRun({ text: criterion.description })
                ],
                indent: { left: 360 },
                spacing: { after: 100 }
              }),
              
              ...(criterion.findings.length > 0 ? [
                new Paragraph({
                  children: [
                    new TextRun({ text: "Findings:", bold: true })
                  ],
                  indent: { left: 360 },
                  spacing: { after: 50 }
                }),
                
                ...criterion.findings.map(finding => 
                  new Paragraph({
                    children: [
                      new TextRun({ text: "• " }),
                      new TextRun({ text: finding })
                    ],
                    indent: { left: 720 },
                    spacing: { after: 50 }
                  })
                )
              ] : []),
              
              ...(criterion.recommendations.length > 0 ? [
                new Paragraph({
                  children: [
                    new TextRun({ text: "Recommendations:", bold: true, color: "006600" })
                  ],
                  indent: { left: 360 },
                  spacing: { before: 100, after: 50 }
                }),
                
                ...criterion.recommendations.map(rec => 
                  new Paragraph({
                    children: [
                      new TextRun({ text: "• ", color: "006600" }),
                      new TextRun({ text: rec, color: "006600" })
                    ],
                    indent: { left: 720 },
                    spacing: { after: 50 }
                  })
                )
              ] : [])
            ])
          ]),
          
          // Final Summary
          new Paragraph({
            text: "Audit Summary",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 600, after: 200 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({ text: "Total Pages Analyzed: ", bold: true }),
              new TextRun({ text: auditResults.pages.length.toString() })
            ],
            spacing: { after: 100 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({ text: "Weighted Score: ", bold: true }),
              new TextRun({ text: `${auditResults.totalWeightedScore} / ${auditResults.maxPossibleScore}` })
            ],
            spacing: { after: 100 }
          }),
          
          new Paragraph({
            children: [
              new TextRun({ text: "Overall Performance: ", bold: true }),
              new TextRun({ 
                text: `${auditResults.overallScore}%`,
                color: auditResults.overallScore >= 80 ? "00AA00" : 
                       auditResults.overallScore >= 60 ? "FF8800" : "AA0000",
                bold: true
              })
            ],
            spacing: { after: 200 }
          })
        ]
      }]
    });

    const buffer = await Packer.toBuffer(doc);
    
    console.log(`PDP audit DOCX generated successfully (${Math.round(buffer.length / 1024)}KB)`);
    return buffer;
    
  } catch (error) {
    console.error('Failed to generate PDP audit DOCX:', error);
    throw new Error(`DOCX generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}