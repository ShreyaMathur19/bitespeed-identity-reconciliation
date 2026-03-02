import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const identifyContact = async (data: {
  email?: string;
  phoneNumber?: string;
}) => {
  const { email, phoneNumber } = data;

  const matchedContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { email: email ?? undefined },
        { phoneNumber: phoneNumber ?? undefined },
      ],
    },
  });

  if (matchedContacts.length === 0) {
    const newContact = await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkPrecedence: "primary",
      },
    });

    return formatResponse(newContact.id);
  }

  const contactIds = matchedContacts.map(c => c.id);

  const clusterContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { id: { in: contactIds } },
        { linkedId: { in: contactIds } },
      ],
    },
  });

  const primary = clusterContacts.reduce((oldest, current) =>
    current.createdAt < oldest.createdAt ? current : oldest
  );

  await Promise.all(
    clusterContacts.map(async contact => {
      if (contact.id !== primary.id && contact.linkPrecedence === "primary") {
        await prisma.contact.update({
          where: { id: contact.id },
          data: {
            linkedId: primary.id,
            linkPrecedence: "secondary",
          },
        });
      }
    })
  );

  const emailExists = clusterContacts.some(c => c.email === email);
  const phoneExists = clusterContacts.some(c => c.phoneNumber === phoneNumber);

  if (!emailExists || !phoneExists) {
    await prisma.contact.create({
      data: {
        email,
        phoneNumber,
        linkedId: primary.id,
        linkPrecedence: "secondary",
      },
    });
  }

  return formatResponse(primary.id);
};

const formatResponse = async (primaryId: number) => {
  const allContacts = await prisma.contact.findMany({
    where: {
      OR: [
        { id: primaryId },
        { linkedId: primaryId },
      ],
    },
    orderBy: { createdAt: "asc" },
  });

  const primary = allContacts.find(c => c.id === primaryId)!;

  return {
    contact: {
      primaryContactId: primary.id,
      emails: [...new Set(allContacts.map(c => c.email).filter(Boolean))],
      phoneNumbers: [...new Set(allContacts.map(c => c.phoneNumber).filter(Boolean))],
      secondaryContactIds: allContacts
        .filter(c => c.linkPrecedence === "secondary")
        .map(c => c.id),
    },
  };
};
