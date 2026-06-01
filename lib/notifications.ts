import { prisma } from "./prisma";

export async function createNotification(params: {
  recipientId?: string;
  roleTarget?: string;
  type: string;
  title: string;
  message: string;
  link?: string;
}) {
  try {
    return await prisma.notification.create({
      data: {
        recipient: params.recipientId,
        role_target: params.roleTarget,
        type: params.type,
        title: params.title,
        message: params.message,
        link: params.link,
      },
    });
  } catch (error) {
    console.error("Failed to create notification:", error);
  }
}
