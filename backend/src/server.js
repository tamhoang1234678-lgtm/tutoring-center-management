import 'dotenv/config';
import app from './app.js';
import prisma from './lib/prisma.js';

const PORT = Number(process.env.PORT) || 4000;

const server = app.listen(PORT, () => {
    console.log(`TutorOS API server đang chạy tại http://localhost:${PORT}`);
});

async function shutdown(signal) {
    console.log(`Nhận tín hiệu ${signal}, đang đóng server...`);
    server.close(async () => {
        await prisma.$disconnect();
        process.exit(0);
    });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
