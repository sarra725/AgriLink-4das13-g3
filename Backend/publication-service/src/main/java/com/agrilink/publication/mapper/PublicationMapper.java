package com.agrilink.publication.mapper;

import com.agrilink.publication.dto.CommentaireResponse;
import com.agrilink.publication.dto.FavorisResponse;
import com.agrilink.publication.dto.LikeResponse;
import com.agrilink.publication.dto.PostResponse;
import com.agrilink.publication.entity.Commentaire;
import com.agrilink.publication.entity.Favoris;
import com.agrilink.publication.entity.Like;
import com.agrilink.publication.entity.Post;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class PublicationMapper {

    public double computePopularityScore(Post post, long commentairesCount, long likesCount, long favorisCount) {
        double raw = (likesCount * 2.0) + (commentairesCount * 3.0) + (favorisCount * 4.0) + (post.getVues() * 0.5);
        long hoursOld = post.getDatePublication() != null
                ? Math.max(0, Duration.between(post.getDatePublication(), LocalDateTime.now()).toHours())
                : 0;
        double decay = 1.0 + (hoursOld / 48.0);
        return Math.round((raw / decay) * 100.0) / 100.0;
    }

    public PostResponse toPostResponse(Post post, long commentairesCount, long likesCount, long favorisCount) {
        return new PostResponse(
                post.getId(),
                post.getTitre(),
                post.getContenu(),
                post.getDatePublication(),
                post.getDateModification(),
                post.isModifie(),
                post.isBrouillon(),
                post.getPopulaire(),
                post.getVues(),
                post.getUserId(),
                post.getAuthorSubject(),
                post.getAuthorName() != null ? post.getAuthorName() : "Membre #" + post.getUserId(),
                post.getAuthorRole() != null ? post.getAuthorRole() : "UTILISATEUR",
                post.getCategorie(),
                post.getHashtags(),
                post.getImages() != null ? post.getImages() : List.of(),
                post.getMeilleureReponseId(),
                post.getModerationStatus(),
                commentairesCount,
                likesCount,
                favorisCount,
                computePopularityScore(post, commentairesCount, likesCount, favorisCount)
        );
    }

    public CommentaireResponse toCommentaireResponse(Commentaire commentaire) {
        return new CommentaireResponse(
                commentaire.getId(),
                commentaire.getContenu(),
                commentaire.getDateCommentaire(),
                commentaire.getUserId(),
                commentaire.getAuthorSubject(),
                commentaire.getAuthorName() != null ? commentaire.getAuthorName() : "Membre #" + commentaire.getUserId(),
                commentaire.getPost().getId(),
                commentaire.getParentId(),
                commentaire.getLikesCount(),
                commentaire.isModifie()
        );
    }

    public LikeResponse toLikeResponse(Like like) {
        return new LikeResponse(
                like.getId(),
                like.getStatut(),
                like.getUserId(),
                like.getPost().getId()
        );
    }

    public FavorisResponse toFavorisResponse(Favoris favoris) {
        return new FavorisResponse(
                favoris.getId(),
                favoris.getDateAjout(),
                favoris.getUserId(),
                favoris.getPost().getId()
        );
    }
}
