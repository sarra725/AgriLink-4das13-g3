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

@Component
public class PublicationMapper {

    public PostResponse toPostResponse(Post post, long commentairesCount, long likesCount, long favorisCount) {
        return new PostResponse(
                post.getId(),
                post.getTitre(),
                post.getContenu(),
                post.getDatePublication(),
                post.getPopulaire(),
                post.getUserId(),
                commentairesCount,
                likesCount,
                favorisCount
        );
    }

    public CommentaireResponse toCommentaireResponse(Commentaire commentaire) {
        return new CommentaireResponse(
                commentaire.getId(),
                commentaire.getContenu(),
                commentaire.getDateCommentaire(),
                commentaire.getUserId(),
                commentaire.getPost().getId()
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
