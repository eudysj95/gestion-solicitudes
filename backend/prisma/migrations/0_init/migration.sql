-- CreateTable
CREATE TABLE `usuarios` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `nombre` VARCHAR(191) NOT NULL,
    `rol` ENUM('ADMIN', 'AGENTE') NOT NULL DEFAULT 'AGENTE',
    `activo` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `usuarios_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `solicitudes` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `codigo` VARCHAR(191) NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `descripcion` VARCHAR(191) NOT NULL,
    `categoria` ENUM('ACCESO_USUARIOS', 'HARDWARE', 'SOFTWARE', 'RED_INTERNET', 'IMPRESORAS') NOT NULL,
    `estado` ENUM('RECIBIDA', 'EN_PROCESO', 'RESUELTA', 'RECHAZADA') NOT NULL DEFAULT 'RECIBIDA',
    `prioridad` ENUM('BAJA', 'MEDIA', 'ALTA') NOT NULL DEFAULT 'MEDIA',
    `nombreSolicitante` VARCHAR(191) NOT NULL,
    `emailSolicitante` VARCHAR(191) NOT NULL,
    `usuarioAsignadoId` INTEGER NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `solicitudes_codigo_key`(`codigo`),
    INDEX `solicitudes_estado_idx`(`estado`),
    INDEX `solicitudes_categoria_idx`(`categoria`),
    INDEX `solicitudes_emailSolicitante_idx`(`emailSolicitante`),
    INDEX `solicitudes_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `historial_estados` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `solicitudId` INTEGER NOT NULL,
    `estadoAnterior` ENUM('RECIBIDA', 'EN_PROCESO', 'RESUELTA', 'RECHAZADA') NULL,
    `estadoNuevo` ENUM('RECIBIDA', 'EN_PROCESO', 'RESUELTA', 'RECHAZADA') NOT NULL,
    `usuarioId` INTEGER NULL,
    `comentario` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `historial_estados_solicitudId_idx`(`solicitudId`),
    INDEX `historial_estados_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `solicitudes` ADD CONSTRAINT `solicitudes_usuarioAsignadoId_fkey` FOREIGN KEY (`usuarioAsignadoId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_estados` ADD CONSTRAINT `historial_estados_solicitudId_fkey` FOREIGN KEY (`solicitudId`) REFERENCES `solicitudes`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `historial_estados` ADD CONSTRAINT `historial_estados_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

