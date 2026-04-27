const https = require('https');

exports.handler = async function(event, context) {
    if (event.httpMethod !== "POST") {
        return { statusCode: 405, body: "Method Not Allowed" };
    }

    try {
        // 유성님이 지정하신 키 이름 'GeminiAPIKey'를 우선적으로 확인합니다.
        const apiKey = process.env.GeminiAPIKey || process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return { 
                statusCode: 500, 
                body: JSON.stringify({ error: "Netlify 환경 변수 'GeminiAPIKey'가 설정되지 않았습니다. 관리자 페이지를 확인해주세요." }) 
            };
        }

        // 유성님의 요청에 따라 최신 Gemini 3 Flash 모델로 업데이트합니다. (2026년 최신 버전)
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
        
        return new Promise((resolve) => {
            const req = https.request(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(event.body)
                }
            }, (res) => {
                let responseBody = '';
                res.on('data', (chunk) => responseBody += chunk);
                res.on('end', () => {
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve({
                            statusCode: 200,
                            headers: { 'Content-Type': 'application/json' },
                            body: responseBody
                        });
                    } else {
                        resolve({
                            statusCode: 500,
                            body: JSON.stringify({ error: `Google API error: ${res.statusCode} ${responseBody}` })
                        });
                    }
                });
            });

            req.on('error', (e) => {
                resolve({
                    statusCode: 500,
                    body: JSON.stringify({ error: e.message })
                });
            });

            req.write(event.body);
            req.end();
        });

    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message || "Internal Server Error" })
        };
    }
};
