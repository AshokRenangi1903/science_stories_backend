import fs from "node:fs";
import path from "node:path";
import { prisma } from "../config/db.js";

const uploadDirectory = path.resolve(process.env.IMAGE_UPLOAD_DIR || "uploads");

// Recursively checks whether a JSON value contains an image URL.
function containsImageUrl(value, imageUrl) {
  if (value === imageUrl) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.some((item) => containsImageUrl(item, imageUrl));
  }

  if (value !== null && typeof value === "object") {
    return Object.values(value).some((item) =>
      containsImageUrl(item, imageUrl),
    );
  }

  return false;
}

async function removePhysicalImage(filename) {
  // Prevent path traversal.
  if (!filename || path.basename(filename) !== filename) {
    throw new Error("Invalid image filename.");
  }

  const filePath = path.join(uploadDirectory, filename);

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error;
    }
  }
}

export async function deleteProfileImageIfUnused(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") {
    return;
  }

  // Only images managed by our upload system are handled here.
  const uploadedImages = await prisma.uploadedImage.findMany({
    where: { imageUrl },
  });

  if (uploadedImages.length === 0) {
    return;
  }

  for (const image of uploadedImages) {
    // Check whether another user still uses this image.
    const userReferences = await prisma.user.count({
      where: {
        profileImage: image.imageUrl,
      },
    });

    // Check whether a story uses this image.
    const storyReferences = await prisma.story.count({
      where: {
        imageUrl: image.imageUrl,
      },
    });

    // Check image URLs inside story block JSON content.
    const storyBlocks = await prisma.storyBlock.findMany({
      select: {
        content: true,
      },
    });

    const blockReferences = storyBlocks.some((block) =>
      containsImageUrl(block.content, image.imageUrl),
    );

    // Preserve the image if it is still being used.
    if (userReferences > 0 || storyReferences > 0 || blockReferences) {
      console.log(`Preserving shared image: ${image.filename}`);
      continue;
    }

    // No remaining references: remove the physical file.
    await removePhysicalImage(image.filename);

    // Remove its metadata from PostgreSQL.
    await prisma.uploadedImage.delete({
      where: {
        id: image.id,
      },
    });

    console.log(`Deleted unused profile image: ${image.filename}`);
  }
}
