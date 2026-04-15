CREATE TYPE "UserGender" AS ENUM ('male', 'female', 'non_binary', 'prefer_not_to_say');

ALTER TABLE "User"
ADD COLUMN "fullName" TEXT,
ADD COLUMN "gender" "UserGender";
