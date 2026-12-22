
export default async function handler(req, res) {
    const owner = 'sebastianwel';
    const repo = 'hvv-epaper';

    const allowedFiles = [
        'config.json',
        'draw.json',
        'image.json',
        'mood.json',
        'todo.json',
        'gallery/index.json'
    ];

    const isAllowed = (file) =>
        allowedFiles.includes(file) ||
        /^gallery\/photo_[0-9]+\.json$/.test(file || '');

    const headers = {
        'Authorization': `token ${process.env.GITHUB_TOKEN}`,
        'User-Agent': 'Vercel-App',
        'Accept': 'application/vnd.github.v3+json'
    };

    if (req.method === 'GET') {
        const { file } = req.query;

        if (!isAllowed(file)) {
            return res.status(400).json({ error: 'Invalid file' });
        }

        try {
            const response = await fetch(
                `https://api.github.com/repos/${owner}/${repo}/contents/${file}`,
                { headers }
            );

            if (!response.ok) {
                return res.status(response.status).json({
                    error: 'Datei konnte nicht geladen werden'
                });
            }

            const fileData = await response.json();
            const content = Buffer.from(
                fileData.content.replace(/\n/g, ''),
                'base64'
            ).toString('utf8');

            return res.status(200).json(JSON.parse(content));
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    }

    if (req.method === 'POST') {
        const { file, content } = req.body || {};

        if (!isAllowed(file)) {
            return res.status(400).json({ error: 'Invalid file' });
        }

        try {
            const url = `https://api.github.com/repos/${owner}/${repo}/contents/${file}`;

            const getRes = await fetch(url, { headers });

            let sha;
            if (getRes.ok) {
                const fileData = await getRes.json();
                sha = fileData.sha;
            }

            const payload = {
                message: `Update ${file} via Web-App`,
                content: Buffer.from(
                    JSON.stringify(content, null, 2)
                ).toString('base64')
            };

            if (sha) payload.sha = sha;

            const putRes = await fetch(url, {
                method: 'PUT',
                headers: {
                    ...headers,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const result = await putRes.json();

            if (!putRes.ok) {
                return res.status(putRes.status).json({
                    error: result.message || 'GitHub-Fehler'
                });
            }

            return res.status(200).json({ success: true });
        } catch (error) {
            return res.status(500).json({ error: error.message });
        }
    }

    return res.status(405).json({ error: 'Method not allowed' });
}
