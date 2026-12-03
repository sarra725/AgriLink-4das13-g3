package com.example.AuthService.dto;

public record UserStatisticsResponse(

        long totalUtilisateurs,

        long utilisateursActifs,

        long utilisateursInactifs,

        long nombreAdmins,

        long nombreClients,

        long nombreAgriculteurs,

        long nombreTransporteurs

) {}