import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/pages/api/auth/[...nextauth]';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: '请先登录' }, { status: 401 });

  try {
    const body = await req.json();
    const ids: string[] = Array.isArray(body.ids)
      ? Array.from(new Set<string>(body.ids.filter((id: unknown): id is string => typeof id === 'string')))
      : [];
    if (ids.length === 0 || ids.length > 500) return NextResponse.json({ error: '请选择 1 到 500 条灵感' }, { status: 400 });

    if (body.action === 'delete') {
      const result = await prisma.inspiration.deleteMany({ where: { id: { in: ids }, userId } });
      return NextResponse.json({ success: true, count: result.count });
    }

    const status = body.status;
    if (body.action !== 'status' || !['ORIGINAL', 'BUILDING', 'ACHIEVED'].includes(status)) {
      return NextResponse.json({ error: '无效的批量操作' }, { status: 400 });
    }
    const result = await prisma.inspiration.updateMany({ where: { id: { in: ids }, userId }, data: { status } });
    return NextResponse.json({ success: true, count: result.count });
  } catch (error) {
    console.error('批量管理灵感失败:', error);
    return NextResponse.json({ error: '批量操作失败，请重试' }, { status: 500 });
  }
}
